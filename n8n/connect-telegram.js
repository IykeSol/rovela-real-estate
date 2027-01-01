// Connects your Telegram bot, so customers can chat with Rovela there. Run it yourself: node n8n/connect-telegram.js
// It asks for the token that BotFather gave you (the token is never shown).
// The token is stored in your online n8n only. It is not saved on this computer.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ask, n8n, wake, STORE } = require('./connect-email.js');

const WORKFLOW = 'Rovela - Telegram Chat';
const ENQUIRIES = ['Rovela - Property Enquiry', 'Rovela - WhatsApp Chat']; // their Telegram Alert step uses the same bot
const TELEGRAM = 'https://api.telegram.org';

// Asks Telegram itself. The error never repeats the address, because the token is part of it.
async function telegram(token, method, api = TELEGRAM) {
  let res;
  try { res = await fetch(`${api}/bot${token}/${method}`, { signal: AbortSignal.timeout(20000) }); } catch { throw new Error('Could not reach Telegram. Check your internet connection.'); }
  const body = await res.json().catch(() => ({}));
  if (!body.ok) throw new Error(res.status === 401 || res.status === 404 ? 'Telegram does not know this token. Copy it again from BotFather.' : `Telegram answered ${res.status}.`);
  return body.result;
}

// Stores the token in n8n, then switches the workflow on, which tells Telegram where to send messages.
async function connect(o, { token, api = TELEGRAM, workflow = WORKFLOW, enquiries = ENQUIRIES }) {
  const found = (await n8n(o, 'GET', '/workflows?name=' + encodeURIComponent(workflow))).data.filter((w) => w.name === workflow);
  if (found.length !== 1) throw new Error(`Found ${found.length} workflows called "${workflow}", expected one.`);
  const w = await n8n(o, 'GET', '/workflows/' + found[0].id);
  const steps = w.nodes.filter((n) => /\.telegram(Trigger)?$/.test(n.type));
  const old = steps[0]?.credentials?.telegramApi?.id;
  const credential = await n8n(o, 'POST', '/credentials', { name: 'Rovela Telegram', type: 'telegramApi', data: { accessToken: token, baseUrl: api } });
  try {
    for (const step of steps) step.credentials = { telegramApi: { id: credential.id, name: 'Rovela Telegram' } };
    const settings = { executionOrder: 'v1', ...(w.settings?.errorWorkflow && { errorWorkflow: w.settings.errorWorkflow }) };
    if (w.active) await n8n(o, 'POST', `/workflows/${w.id}/deactivate`);
    await n8n(o, 'PUT', '/workflows/' + w.id, { name: w.name, nodes: w.nodes, connections: w.connections, settings });
    await n8n(o, 'POST', `/workflows/${w.id}/activate`);
  } catch (error) {
    if (!old) await n8n(o, 'DELETE', '/credentials/' + credential.id).catch(() => {});
    throw error;
  }
  // n8n tells Telegram its address a little later, so wait until Telegram has had it three times in a row.
  const end = Date.now() + 90000;
  for (let steady = 0; steady < 3;) {
    if (Date.now() > end) throw new Error('The workflow is on, but Telegram has no address to send messages to.');
    await new Promise((r) => setTimeout(r, 1500));
    const info = await telegram(token, 'getWebhookInfo', api).catch(() => ({}));
    steady = info.url ? steady + 1 : 0;
  }
  for (const name of [].concat(enquiries)) {
    const other = (await n8n(o, 'GET', '/workflows?name=' + encodeURIComponent(name))).data.find((x) => x.name === name);
    const e = other && await n8n(o, 'GET', '/workflows/' + other.id);
    const alerts = e ? e.nodes.filter((n) => n.type === 'n8n-nodes-base.telegram') : [];
    if (alerts.length) {
      for (const step of alerts) step.credentials = { telegramApi: { id: credential.id, name: 'Rovela Telegram' } };
      await n8n(o, 'PUT', '/workflows/' + e.id, { name: e.name, nodes: e.nodes, connections: e.connections, settings: { executionOrder: 'v1', ...(e.settings?.errorWorkflow && { errorWorkflow: e.settings.errorWorkflow }) } });
      const now = await n8n(o, 'GET', '/workflows/' + e.id);
      if (e.active && (!now.active || now.activeVersionId !== now.versionId)) await n8n(o, 'POST', `/workflows/${e.id}/activate`);
    }
  }
  if (old) await n8n(o, 'DELETE', '/credentials/' + old).catch(() => {}); // the one used before
}

// Saves the bot's name in Vercel, so the website shows the Telegram link, then puts the website live again.
function showOnWebsite(username) {
  const site = path.join(__dirname, '..', 'site');
  const vercel = (args, input) => spawnSync(`npx -y vercel@latest ${args} --scope iykesols-projects`, { cwd: site, shell: true, input, encoding: 'utf8' }).status === 0;
  if (!vercel('env add NEXT_PUBLIC_TELEGRAM_BOT production --force', username)) throw new Error('The bot works, but Vercel did not save its name for the website.');
  console.log('   Putting the website live again (about a minute)...');
  if (!vercel('deploy --prod --yes', '')) throw new Error('The bot works, but the website did not go live again.');
}

module.exports = { connect, telegram };

if (require.main === module) (async () => {
  if (!process.stdin.isTTY) throw new Error('Run this in a terminal window.');
  if (!fs.existsSync(STORE)) throw new Error('Run node n8n/connect-online.js first.');
  const o = JSON.parse(fs.readFileSync(STORE, 'utf8'));
  console.log('Waking your online n8n...\n');
  await wake(o.site);
  let token, bot;
  for (;;) {
    token = await ask('Paste the token from BotFather (right-click pastes, nothing appears), then press Enter: ', true);
    if (!/^\d{6,}:[\w-]{30,}$/.test(token)) { console.log('   Not right yet: a token looks like 1234567890:AAH... with no spaces.\n'); continue; }
    try { bot = await telegram(token, 'getMe'); break; } catch (error) { console.log(`   Not right yet: ${error.message}\n`); }
  }
  if (!/^\w{5,32}$/.test(bot.username)) throw new Error('Telegram gave an unexpected bot name.');
  console.log(`   Found your bot: @${bot.username}. Connecting it...`);
  await connect(o, { token });
  console.log('   Your bot is on');
  showOnWebsite(bot.username);
  console.log(`\nDone. Open https://t.me/${bot.username}, press Start and send a message.`);
})().catch((error) => { console.log('\nNot finished: ' + error.message + '\nRun it again when ready.'); process.exit(1); });
