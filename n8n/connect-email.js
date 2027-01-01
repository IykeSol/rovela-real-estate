// Emails you about each new enquiry, and sends the customer one confirmation. Run it yourself: node n8n/connect-email.js
// It asks for a Gmail address and a Google app password (the password is never shown).
// The password is stored in your online n8n only. It is not saved on this computer.
const fs = require('fs');
const os = require('os');
const path = require('path');
const tls = require('tls');
const net = require('net');
const readline = require('readline');
const { spawnSync } = require('child_process');
const { Writable } = require('stream');

const STORE = path.join(os.homedir(), 'n8n-local', 'rovela-online.json');
const WORKFLOW = 'Rovela - Property Enquiry';
const NODE = 'Email Alert';
const CUSTOMER = 'Email Customer';
const CHATS = ['Rovela - Telegram Chat', 'Rovela - WhatsApp Chat']; // optional, they email you too
const ERRORS = 'Rovela - Error Alert'; // optional second workflow that reports failures
const GMAIL = { host: 'smtp.gmail.com', port: 465, secure: true };
const visible = (text) => text.replace(/[^\x21-\x7E]/g, '');
const isEmail = (text) => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(text);

function ask(question, hidden) {
  return new Promise((resolve) => {
    if (hidden) process.stdout.write(question);
    const output = hidden ? new Writable({ write: (chunk, encoding, done) => done() }) : process.stdout;
    const rl = readline.createInterface({ input: process.stdin, output, terminal: true });
    rl.on('SIGINT', () => { console.log('\nStopped.'); process.exit(1); });
    rl.question(hidden ? '' : question, (answer) => { rl.close(); if (hidden) console.log(); resolve(visible(answer)); });
  });
}

// Signs in to the mail server and leaves again, without sending anything.
function checkLogin(user, password, mail = GMAIL) {
  return new Promise((resolve, reject) => {
    const socket = mail.secure ? tls.connect({ host: mail.host, port: mail.port, servername: mail.host }) : net.connect(mail.port, mail.host);
    const fail = (text) => { socket.destroy(); reject(new Error(text)); };
    socket.setTimeout(20000, () => fail('The mail server did not answer. Check your internet connection.'));
    socket.on('error', () => fail('Could not reach the mail server. Check your internet connection.'));
    const steps = ['EHLO localhost', 'AUTH PLAIN ' + Buffer.from(`\0${user}\0${password}`).toString('base64')];
    let text = '';
    socket.on('data', (data) => {
      text += data;
      const last = text.trimEnd().split('\r\n').pop();
      if (!text.endsWith('\r\n') || !/^\d{3} /.test(last)) return;
      text = '';
      if (last.startsWith('235')) { socket.end('QUIT\r\n'); return resolve(); }
      if (last.startsWith('535') || last.startsWith('534')) return fail('Google refused it. Use a 16-letter app password, not your normal Gmail password, and check the address.');
      if (!/^2/.test(last) || !steps.length) return fail('The mail server gave an unexpected answer.');
      socket.write(steps.shift() + '\r\n');
    });
  });
}

async function n8n(o, method, route, body) {
  const res = await fetch(o.site + '/api/v1' + route, {
    method, headers: { 'X-N8N-API-KEY': o.apiKey, 'content-type': 'application/json' },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`n8n answered ${res.status} to ${method} ${route.split('?')[0]}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
}

async function wake(site) {
  const end = Date.now() + 90000;
  while (Date.now() < end) {
    try { if ((await fetch(site + '/healthz/readiness', { signal: AbortSignal.timeout(30000) })).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error('Your online n8n did not wake up. Try again in a minute.');
}

// Stores the password in n8n, then switches the email step on. Returns the new credential's id.
async function connect(o, { user, password, mail = GMAIL, workflow = WORKFLOW, errors = ERRORS, chats = CHATS }) {
  const found = (await n8n(o, 'GET', '/workflows?name=' + encodeURIComponent(workflow))).data.filter((w) => w.name === workflow);
  if (found.length !== 1) throw new Error(`Found ${found.length} workflows called "${workflow}", expected one.`);
  const w = await n8n(o, 'GET', '/workflows/' + found[0].id);
  const step = w.nodes.find((n) => n.name === NODE);
  if (!step) throw new Error(`The workflow has no "${NODE}" step.`);
  const old = step.credentials?.smtp?.id;

  const credential = await n8n(o, 'POST', '/credentials', { name: 'Rovela Email', type: 'smtp',
    data: { user, password, host: mail.host, port: mail.port, secure: mail.secure, ...(mail.secure ? {} : { disableStartTls: true }) } });
  try {
    step.parameters.fromEmail = `Rovela website <${user}>`;
    step.parameters.toEmail = user;
    step.credentials = { smtp: { id: credential.id, name: 'Rovela Email' } };
    delete step.disabled;
    const customer = w.nodes.find((n) => n.name === CUSTOMER);
    if (customer) {
      customer.parameters.fromEmail = `Rovela Real Estate <${user}>`;
      customer.credentials = step.credentials;
      delete customer.disabled;
    }
    const settings = Object.fromEntries(Object.entries(w.settings || {}).filter(([k]) => ['executionOrder', 'timezone', 'saveManualExecutions', 'saveDataErrorExecution', 'saveDataSuccessExecution', 'saveExecutionProgress', 'executionTimeout', 'errorWorkflow'].includes(k)));
    await n8n(o, 'PUT', '/workflows/' + w.id, { name: w.name, nodes: w.nodes, connections: w.connections, settings });
    const now = await n8n(o, 'GET', '/workflows/' + w.id);
    if (!now.active || (now.activeVersionId && now.activeVersionId !== now.versionId)) await n8n(o, 'POST', `/workflows/${w.id}/activate`);
  } catch (error) {
    await n8n(o, 'DELETE', '/credentials/' + credential.id).catch(() => {});
    throw error;
  }
  const report = (await n8n(o, 'GET', '/workflows?name=' + encodeURIComponent(errors))).data.find((x) => x.name === errors);
  if (report) {
    const e = await n8n(o, 'GET', '/workflows/' + report.id);
    for (const n of e.nodes.filter((x) => x.type === 'n8n-nodes-base.emailSend')) {
      n.parameters.fromEmail = `Rovela website <${user}>`;
      n.parameters.toEmail = user;
      n.credentials = { smtp: { id: credential.id, name: 'Rovela Email' } };
      delete n.disabled;
    }
    await n8n(o, 'PUT', '/workflows/' + e.id, { name: e.name, nodes: e.nodes, connections: e.connections, settings: { executionOrder: 'v1' } });
    const now = await n8n(o, 'GET', '/workflows/' + e.id);
    if (!now.active || (now.activeVersionId && now.activeVersionId !== now.versionId)) await n8n(o, 'POST', `/workflows/${e.id}/activate`);
  }
  for (const name of chats) {
    const other = (await n8n(o, 'GET', '/workflows?name=' + encodeURIComponent(name))).data.find((x) => x.name === name);
    if (!other) continue;
    const c = await n8n(o, 'GET', '/workflows/' + other.id);
    for (const n of c.nodes.filter((x) => x.type === 'n8n-nodes-base.emailSend')) {
      n.parameters.fromEmail = `Rovela website <${user}>`;
      n.parameters.toEmail = user;
      n.credentials = { smtp: { id: credential.id, name: 'Rovela Email' } };
      delete n.disabled;
    }
    await n8n(o, 'PUT', '/workflows/' + c.id, { name: c.name, nodes: c.nodes, connections: c.connections, settings: { executionOrder: 'v1', ...(c.settings?.errorWorkflow && { errorWorkflow: c.settings.errorWorkflow }) } });
    const now = await n8n(o, 'GET', '/workflows/' + c.id);
    if (c.active && (!now.active || (now.activeVersionId && now.activeVersionId !== now.versionId))) await n8n(o, 'POST', `/workflows/${c.id}/activate`);
  }
  if (old) await n8n(o, 'DELETE', '/credentials/' + old).catch(() => {}); // the one this step used before
  return credential.id;
}

// Saves the address for the contact page in Vercel, then puts the website live again.
function showOnWebsite(address) {
  const site = path.join(__dirname, '..', 'site');
  const vercel = (args, input) => spawnSync(`npx -y vercel@latest ${args} --scope iykesols-projects`, { cwd: site, shell: true, input, encoding: 'utf8' }).status === 0;
  if (!vercel('env add NEXT_PUBLIC_CONTACT_EMAIL production --force', address)) throw new Error('Vercel did not save the website address.');
  console.log('   Saved. Putting the website live again (about a minute)...');
  if (!vercel('deploy --prod --yes', '')) throw new Error('The address is saved, but the website did not go live again.');
}

module.exports = { connect, checkLogin, ask, n8n, wake, STORE };

if (require.main === module) (async () => {
  if (!process.stdin.isTTY) throw new Error('Run this in a terminal window.');
  if (!fs.existsSync(STORE)) throw new Error('Run node n8n/connect-online.js first.');
  const o = JSON.parse(fs.readFileSync(STORE, 'utf8'));
  console.log('Waking your online n8n...\n');
  await wake(o.site);
  let user, password;
  for (;;) {
    user = await ask('STEP 1. Type the Gmail address that should get the alerts: ');
    if (!isEmail(user)) { console.log('   Not right yet: type the full address, with the @ sign.\n'); continue; }
    password = await ask('STEP 2. Paste the 16-letter app password (right-click pastes, nothing appears): ', true);
    if (password.length !== 16) { console.log(`   Not right yet: that has ${password.length} characters. An app password has 16 letters.\n`); continue; }
    console.log('   Checking with Google...');
    try { await checkLogin(user, password); break; } catch (error) { console.log(`   Not right yet: ${error.message}\n`); }
  }
  await connect(o, { user, password });
  console.log('   Email alerts are on\n');
  let shown;
  do {
    shown = await ask('STEP 3. Email to show visitors on the website (press Enter to use the same one): ') || user;
    if (!isEmail(shown)) console.log('   Not right yet: type the full address, with the @ sign.\n');
  } while (!isEmail(shown));
  showOnWebsite(shown);
  console.log('\nDone. Send a message on your website and check your mailbox.');
})().catch((error) => { console.log('\nNot finished: ' + error.message + '\nRun it again when ready.'); process.exit(1); });
