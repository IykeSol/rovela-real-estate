// Runs while the image is built. When n8n starts, it prepares about 875 editor files at once,
// which passes Vercel's limit of 1,024 open files. This makes it do 40 at a time.
const fs = require('fs');
const file = process.argv[2] || '/usr/local/lib/node_modules/n8n/dist/commands/start.js';
const before = "await Promise.all([compileFile('index.html'), ...files.map(compileFile)]);";
const after = "await compileFile('index.html'); "
  + 'for (let i = 0; i < files.length; i += 40) await Promise.all(files.slice(i, i + 40).map(compileFile));';

const code = fs.readFileSync(file, 'utf8');
if (code.split(before).length !== 2) {
  console.error('This n8n version prepares its editor files differently. Check limit-open-files.js.');
  process.exit(1);
}
fs.writeFileSync(file, code.replace(before, after));
console.log('n8n will prepare its editor files 40 at a time');
