// Sets the login for the online n8n. Run it yourself: node n8n/set-login.js
// It asks for an email and password, and sends them to the rovela-n8n project on Vercel.
// The password is scrambled (bcrypt) first, and is never shown or saved on this computer.
const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');

const n8nHome = path.join(os.homedir(), 'n8n-local');
const modules = path.join(n8nHome, 'node_modules');
const bcrypt = require(require.resolve('bcryptjs', { paths: [path.join(modules, 'n8n'), modules] }));
// Kept outside this folder, because this folder syncs to OneDrive.
const keyFile = path.join(n8nHome, 'rovela-n8n-encryption-key.txt');

function ask(question, hidden) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.on('SIGINT', () => { console.log('\nStopped. Nothing was changed.'); process.exit(1); });
    rl.question(question, (answer) => { rl.close(); if (hidden) console.log(); resolve(answer); });
    if (hidden) rl._writeToOutput = () => {};
  });
}

function save(name, value) {
  const result = spawnSync(
    `npx -y vercel@latest env add ${name} production --sensitive --force --confirm-name ${name} --yes`,
    { cwd: __dirname, input: value, shell: true, encoding: 'utf8' });
  if (result.status !== 0) {
    console.log(`\nCould not save ${name}. Vercel said:\n${(result.stderr || result.stdout || '').slice(-600)}`);
    process.exit(1);
  }
  console.log(`Saved ${name}`);
}

(async () => {
  if (!process.stdin.isTTY) { console.log('Run this in a terminal window.'); process.exit(1); }

  const email = (await ask('Email for your online n8n: ')).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.log('That is not an email address. Run it again.'); process.exit(1); }

  console.log('Choose a new password: 12 or more characters, with a capital letter and a number.');
  console.log('Nothing appears while you type it.');
  const password = await ask('Password: ', true);
  if (/[\x00-\x1F\x7F]/.test(password)) {
    console.log('A hidden character got in, probably from Ctrl+V. Type the password, or right-click to paste. Run it again.'); process.exit(1);
  }
  if (password.length < 12 || Buffer.byteLength(password) > 64 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    console.log('It needs 12 to 64 characters, with a capital letter and a number. Run it again.'); process.exit(1);
  }
  if (password !== await ask('Same password again: ', true)) { console.log('Those did not match. Run it again.'); process.exit(1); }

  // The key locks the accounts you connect in n8n. It must stay the same, so it is reused.
  let key;
  if (fs.existsSync(keyFile)) key = fs.readFileSync(keyFile, 'utf8').trim();
  else { key = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(keyFile, key, { flag: 'wx' }); }
  if (!/^[0-9a-f]{64}$/.test(key)) { console.log(`The key in ${keyFile} looks damaged. Nothing was changed.`); process.exit(1); }

  console.log('\nSaving to Vercel. This takes about a minute.');
  save('N8N_INSTANCE_OWNER_EMAIL', email);
  save('N8N_INSTANCE_OWNER_PASSWORD_HASH', bcrypt.hashSync(password, 12));
  save('N8N_ENCRYPTION_KEY', key);
  console.log(`\nDone. Keep a copy of this file somewhere safe: ${keyFile}`);
})();
