// Runs the website on this computer: node site/dev-server.js, then open http://localhost:4321
// It reads the online n8n's address and secret from the private file outside this folder.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
try {
  const o = JSON.parse(fs.readFileSync(path.join(os.homedir(), 'n8n-local', 'rovela-online.json'), 'utf8'));
  process.env.N8N_URL ||= o.site;
  process.env.ROVELA_WEBSITE_SECRET ||= o.websiteSecret;
} catch { console.log('No saved n8n settings, so the form cannot send.'); }
const types = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2' };
const headers = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname, 'vercel.json'), 'utf8')).headers[0].headers.map((h) => [h.key, h.value]));
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost').pathname;
  for (const [k, v] of Object.entries(headers)) if (k !== 'Strict-Transport-Security') res.setHeader(k, v);
  if (url === '/api/enquiry' || url === '/api/wake') {
    let body = '';
    return req.on('data', (d) => { body += d; if (body.length > 1e5) req.destroy(); }).on('end', () => { req.body = body; require('.' + url)(req, res); });
  }
  const file = path.normalize(path.join(__dirname, url === '/' ? 'index.html' : decodeURIComponent(url)));
  const ok = /^(index\.html|privacy\.html|styles\.css|main\.js|images[\\/][\w-]+\.\w+|fonts[\\/][\w-]+\.woff2)$/.test(path.relative(__dirname, file));
  if (!ok || !fs.existsSync(file)) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('content-type', types[path.extname(file).slice(1)]);
  res.setHeader('cache-control', 'no-cache');
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 4321, '127.0.0.1', () => console.log('Rovela is at http://localhost:' + (process.env.PORT || 4321)));
