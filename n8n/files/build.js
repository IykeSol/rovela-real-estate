// Publishes the files of n8n's page (scripts and styles) as normal website files, so opening n8n does not
// make Vercel start many copies of it. Must match the n8n version in ../Dockerfile: n8n 2.50.23 uses n8n-editor-ui 2.50.16.
const { createHash } = require('crypto');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const VERSION = '2.50.16';
const INTEGRITY = 'sha512-BIT7qaBDIqTlGosChHBP0SD+Yj7uNW9vQWl607OX2RKFLEtWqgRsy7cJfnLBBl2BO7RxgHm3vO/8p3qtPAKezw==';
const out = path.join(process.argv[2] || __dirname, 'public', 'assets');
const work = fs.mkdtempSync(path.join(require('os').tmpdir(), 'n8n-files-'));

(async () => {
  const res = await fetch(`https://registry.npmjs.org/n8n-editor-ui/-/n8n-editor-ui-${VERSION}.tgz`);
  if (!res.ok) throw new Error('download answered ' + res.status);
  const file = Buffer.from(await res.arrayBuffer());
  if ('sha512-' + createHash('sha512').update(file).digest('base64') !== INTEGRITY) throw new Error('the download does not match its checksum');
  fs.writeFileSync(path.join(work, 'editor.tgz'), file);
  execFileSync('tar', ['-xzf', 'editor.tgz', 'package/dist/assets'], { cwd: work });

  const from = path.join(work, 'package', 'dist', 'assets');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  let count = 0;
  for (const name of fs.readdirSync(from, { recursive: true })) {
    const source = path.join(from, name);
    if (!fs.statSync(source).isFile()) continue;
    fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
    // n8n fills in its address when it starts. Here it is always "/".
    if (/\.(js|css)$/.test(name)) fs.writeFileSync(path.join(out, name), fs.readFileSync(source, 'utf8').replace(/\/(?:\{\{BASE_PATH\}\}|%7B%7BBASE_PATH%7D%7D|%257B%257BBASE_PATH%257D%257D)\//g, '/'));
    else fs.copyFileSync(source, path.join(out, name));
    count++;
  }
  if (count < 500) throw new Error('only ' + count + ' files found');
  console.log('n8n page files ready:', count);
})().catch((error) => { console.error('Files not built:', error.message); process.exitCode = 1; })
  .finally(() => fs.rmSync(work, { recursive: true, force: true }));
