// Connects the online n8n. Run it yourself: node n8n/connect-online.js
// It asks for two keys, which are never shown:
//  - your online n8n API key: saved outside this folder, for setting up workflows there
//  - your Gemini key: checked with Google, then stored in your online n8n only, not on this computer
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const { Writable } = require('stream');

const MODEL = 'models/gemini-3.5-flash-lite';
const SITE = 'https://rovela-n8n.vercel.app';
// Outside this folder, because this folder syncs to OneDrive.
const STORE = path.join(os.homedir(), 'n8n-local', 'rovela-online.json');

// Ctrl+V can leave a hidden character in a hidden prompt. Keys only use plain visible characters.
const cleanKey = (text) => text.replace(/[^\x21-\x7E]/g, '');

function ask(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const muted = new Writable({ write: (chunk, encoding, done) => done() });
    const rl = readline.createInterface({ input: process.stdin, output: muted, terminal: true });
    rl.on('SIGINT', () => { console.log('\nStopped.'); process.exit(1); });
    rl.question('', (answer) => { rl.close(); console.log(); resolve(cleanKey(answer)); });
  });
}

// Says what a pasted key looks like, without showing it. Returns '' if it could be an n8n key.
function n8nKeyProblem(key) {
  if (!key) return 'Nothing was pasted. Copy the key, then right-click in this window.';
  if (/^(AIza|AQ\.)/.test(key)) return 'That is your Gemini key. The n8n key goes first, and starts with "eyJ".';
  if (!key.startsWith('eyJ')) return `That is not an n8n key (${key.length} characters). An n8n key is long and starts with "eyJ".`;
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return `Only part of the key was copied (${key.length} characters). Use the copy button next to the key.`;
  return '';
}

function geminiKeyProblem(key) {
  if (!key) return 'Nothing was pasted. Copy the key, then right-click in this window.';
  if (key.startsWith('eyJ')) return 'That is an n8n key. This step needs the Gemini key from Google AI Studio.';
  return '';
}

// Asks until the key works, so one mistake doesn't mean starting over.
async function askUntilItWorks(question, problemWith, check) {
  for (;;) {
    const key = await ask(question);
    let problem = problemWith(key);
    if (!problem) {
      console.log('   Checking...');
      try { await check(key); return key; } catch (error) { problem = error.message; }
    }
    console.log(`   Not right yet: ${problem}\n`);
  }
}

async function wake(site) {
  const end = Date.now() + 90000;
  while (Date.now() < end) {
    try { if ((await fetch(site + '/healthz/readiness', { signal: AbortSignal.timeout(30000) })).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error('Your online n8n did not wake up. Try again in a minute.');
}

async function n8n(site, key, method, route, body) {
  const res = await fetch(site + '/api/v1' + route, {
    method, headers: { 'X-N8N-API-KEY': key, 'content-type': 'application/json' },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  if (res.status === 401) throw new Error('Your online n8n refused that key. It may be old, or from another n8n. Create a new one there.');
  const text = await res.text();
  if (!res.ok) throw new Error(`n8n answered ${res.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
}

async function checkGemini(key, google) {
  const res = await fetch(`${google}/v1beta/${MODEL}`, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(30000) });
  if (res.ok) return;
  const reason = (await res.json().catch(() => ({}))).error?.message || '';
  throw new Error(`Google did not accept the Gemini key (${res.status}). ${reason.split(key).join('[key]').slice(0, 200)}`);
}

async function connect({ apiKey, geminiKey, site = SITE, store = STORE, google = 'https://generativelanguage.googleapis.com' }) {
  await n8n(site, apiKey, 'GET', '/workflows?limit=1');
  console.log('n8n key works');
  await checkGemini(geminiKey, google);
  console.log('Gemini key works');

  // Save the n8n key first, so nothing has to be typed twice if a later step fails.
  const saved = fs.existsSync(store) ? JSON.parse(fs.readFileSync(store, 'utf8')) : {};
  saved.site = site;
  saved.apiKey = apiKey;
  saved.websiteSecret ||= crypto.randomBytes(32).toString('hex');
  const write = () => fs.writeFileSync(store, JSON.stringify(saved, null, 2));
  write();

  saved.geminiCredential = (await n8n(site, apiKey, 'POST', '/credentials',
    { name: 'Rovela Gemini', type: 'googlePalmApi', data: { host: google, apiKey: geminiKey } })).id;
  write();
  // Only the Rovela website will know this secret, so strangers cannot use the enquiry address.
  saved.websiteCredential = (await n8n(site, apiKey, 'POST', '/credentials',
    { name: 'Rovela Website', type: 'httpHeaderAuth', data: { name: 'x-rovela-key', value: saved.websiteSecret } })).id;
  write();
  console.log('Both are connected in your online n8n');
  return saved;
}

module.exports = { connect, cleanKey, n8nKeyProblem, geminiKeyProblem };

if (require.main === module) (async () => {
  if (!process.stdin.isTTY) throw new Error('Run this in a terminal window.');
  console.log('Waking your online n8n...');
  await wake(SITE);
  console.log('\nRight-click to paste, then press Enter. Nothing appears while you paste.');
  console.log('If a key is wrong, you can paste again. Ctrl+C stops.\n');
  const apiKey = await askUntilItWorks('STEP 1. Paste the ONLINE N8N key: ', n8nKeyProblem,
    (key) => n8n(SITE, key, 'GET', '/workflows?limit=1'));
  console.log('   n8n key works\n');
  const geminiKey = await askUntilItWorks('STEP 2. Paste the GEMINI key: ', geminiKeyProblem,
    (key) => checkGemini(key, 'https://generativelanguage.googleapis.com'));
  await connect({ apiKey, geminiKey });
  console.log('\nDone. Your online n8n is ready.');
})().catch((error) => { console.log('\nNot finished: ' + error.message + '\nRun it again when ready.'); process.exit(1); });
