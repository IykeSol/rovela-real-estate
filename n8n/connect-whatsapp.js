// Connects your WhatsApp number, so customers can chat with Rovela there. Run it yourself: node n8n/connect-whatsapp.js
// It asks for three things from your Meta app: the App ID, the App secret and the access token (the last two are never shown).
// They are stored in your online n8n only. Nothing is saved on this computer.
const fs = require('fs');
const { ask, n8n, wake, STORE } = require('./connect-email.js');

const WORKFLOW = 'Rovela - WhatsApp Chat';
const META = 'https://graph.facebook.com/v27.0';
const NEEDED = ['whatsapp_business_messaging', 'whatsapp_business_management'];
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Talks to Meta. Errors show Meta's own words, but never a key.
async function meta(method, route, key, body, api = META) {
  let res;
  try {
    res = await fetch(api + route, { method, headers: { Authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  } catch { throw new Error('Could not reach Meta. Check your internet connection.'); }
  const answer = await res.json().catch(() => ({}));
  if (!res.ok || answer.error) throw new Error('Meta said: ' + String(answer.error?.message || res.status).split(key).join('(key)').slice(0, 200));
  return answer;
}

// Checks the three keys with Meta, without changing anything.
async function check({ appId, secret, token, api = META }) {
  const app = `${appId}|${secret}`;
  try { await meta('GET', `/${appId}?fields=name`, app, undefined, api); } catch (error) {
    throw new Error(/reach Meta/.test(error.message) ? error.message : 'Meta does not accept this App ID and App secret together. Copy both again from App settings, Basic.');
  }
  const { data = {} } = await meta('GET', '/debug_token?input_token=' + encodeURIComponent(token), app, undefined, api).catch(() => ({}));
  if (!data.is_valid) throw new Error('Meta does not accept this access token. Generate a new one and copy all of it.');
  if (String(data.app_id) !== appId) throw new Error('This access token belongs to another app. Choose your Rovela app when you generate it.');
  const missing = NEEDED.filter((p) => !(data.scopes || []).includes(p));
  if (missing.length) throw new Error('This access token has no permission for: ' + missing.join(', ') + '. Generate it again and tick them.');
  const accounts = (data.granular_scopes || []).find((s) => s.scope === NEEDED[1])?.target_ids || [];
  return { ends: data.expires_at ? new Date(data.expires_at * 1000) : null, accounts };
}

const numbers = async ({ token, account, api = META }) =>
  (await meta('GET', `/${account}/phone_numbers?fields=id,display_phone_number,verified_name,status,code_verification_status`, token, undefined, api)).data || [];

// Stores the keys in n8n, switches the workflow on, then tells Meta where to send messages.
async function connect(o, { appId, secret, token, account, api = META, workflow = WORKFLOW }) {
  const found = (await n8n(o, 'GET', '/workflows?name=' + encodeURIComponent(workflow))).data.filter((w) => w.name === workflow);
  if (found.length !== 1) throw new Error(`Found ${found.length} workflows called "${workflow}", expected one.`);
  const w = await n8n(o, 'GET', '/workflows/' + found[0].id);
  const keys = [
    { type: 'crypto', name: 'Rovela WhatsApp Signature', data: { hmacSecret: secret }, steps: w.nodes.filter((n) => n.type === 'n8n-nodes-base.crypto') },
    { type: 'whatsAppApi', name: 'Rovela WhatsApp', data: { accessToken: token, businessAccountId: account }, steps: w.nodes.filter((n) => n.parameters.nodeCredentialType === 'whatsAppApi') },
  ];
  const old = keys.map((k) => k.steps[0]?.credentials?.[k.type]?.id).filter(Boolean);
  const made = [];
  let saved = false;
  try {
    for (const k of keys) {
      const { id } = await n8n(o, 'POST', '/credentials', { name: k.name, type: k.type, data: k.data });
      made.push(id);
      for (const step of k.steps) step.credentials = { [k.type]: { id, name: k.name } };
    }
    const settings = { executionOrder: 'v1', ...(w.settings?.errorWorkflow && { errorWorkflow: w.settings.errorWorkflow }) };
    await n8n(o, 'PUT', '/workflows/' + w.id, { name: w.name, nodes: w.nodes, connections: w.connections, settings });
    saved = true;
    const now = await n8n(o, 'GET', '/workflows/' + w.id);
    if (!now.active || (now.activeVersionId && now.activeVersionId !== now.versionId)) await n8n(o, 'POST', `/workflows/${w.id}/activate`);
  } catch (error) {
    if (!saved) for (const id of made) await n8n(o, 'DELETE', '/credentials/' + id).catch(() => {});
    throw error;
  }
  for (const id of old) await n8n(o, 'DELETE', '/credentials/' + id).catch(() => {}); // the ones used before

  // n8n opens the address a little later. Meta checks it only once, so wait until it has answered three times in a row.
  const address = `${o.site}/webhook/${w.nodes.find((n) => n.name === 'Receive WhatsApp Message').parameters.path}`;
  const end = Date.now() + 90000;
  for (let steady = 0; steady < 3;) {
    if (Date.now() > end) throw new Error('The workflow is on, but its address does not answer yet.');
    await pause(1500);
    const text = await fetch(`${address}?hub.mode=subscribe&hub.verify_token=${w.id}&hub.challenge=12345`, { signal: AbortSignal.timeout(20000) }).then((r) => r.ok && r.text()).catch(() => '');
    steady = text === '12345' ? steady + 1 : 0;
  }
  await meta('POST', `/${appId}/subscriptions`, `${appId}|${secret}`, { object: 'whatsapp_business_account', callback_url: address, verify_token: w.id, fields: 'messages' }, api);
  await meta('POST', `/${account}/subscribed_apps`, token, undefined, api);
}

module.exports = { connect, check, numbers };

if (require.main === module) (async () => {
  if (!process.stdin.isTTY) throw new Error('Run this in a terminal window.');
  if (!fs.existsSync(STORE)) throw new Error('Run node n8n/connect-online.js first.');
  const o = JSON.parse(fs.readFileSync(STORE, 'utf8'));
  console.log('Waking your online n8n...\n');
  await wake(o.site);
  let appId, secret, token, info;
  for (;;) {
    appId = await ask('STEP 1. Type the App ID (only digits): ');
    if (!/^\d{8,20}$/.test(appId)) { console.log('   Not right yet: the App ID has only digits.\n'); continue; }
    secret = await ask('STEP 2. Paste the App secret (right-click pastes, nothing appears): ', true);
    if (!/^[0-9a-f]{32}$/i.test(secret)) { console.log(`   Not right yet: that has ${secret.length} characters. An App secret has 32.\n`); continue; }
    token = await ask('STEP 3. Paste the access token (nothing appears): ', true);
    if (token.length < 50) { console.log('   Not right yet: an access token is much longer.\n'); continue; }
    console.log('   Checking with Meta...');
    try { info = await check({ appId, secret, token }); break; } catch (error) { console.log(`   Not right yet: ${error.message}\n`); }
  }
  if (info.ends) console.log(`   Note: this access token stops working on ${info.ends.toLocaleString()}. Run this again with a new one before then.`);
  let account = info.accounts.length === 1 ? info.accounts[0] : '', lines;
  for (;;) {
    while (!/^\d{8,20}$/.test(account)) account = await ask('STEP 4. Type the WhatsApp Business Account ID (on the API Setup page): ');
    try { lines = await numbers({ token, account }); break; } catch (error) { console.log(`   Not right yet: ${error.message}\n`); account = ''; }
  }
  for (const line of lines) {
    const on = line.status === 'CONNECTED';
    console.log(`   Number: ${line.display_phone_number} (${line.verified_name || 'no name'})${on ? ' is on' : ' is not on yet'}`);
    if (on || line.code_verification_status !== 'VERIFIED') continue;
    if (!/^yes$/i.test(await ask('   Type yes to switch this number on for the bot, or press Enter to skip: '))) continue;
    let pin = '';
    while (!/^\d{6}$/.test(pin)) pin = await ask('   Choose a 6-digit PIN for this number and write it down. If it already has one, use that: ');
    await meta('POST', `/${line.id}/register`, token, { messaging_product: 'whatsapp', pin });
    line.status = 'CONNECTED';
    console.log('   Switched on');
  }
  if (!lines.some((line) => line.status === 'CONNECTED')) throw new Error('This WhatsApp account has no number that is on.');
  console.log('   Connecting the bot...');
  await connect(o, { appId, secret, token, account });
  console.log('\nDone. Send a WhatsApp message to your bot number to try it.');
})().catch((error) => { console.log('\nNot finished: ' + error.message + '\nRun it again when ready.'); process.exit(1); });
