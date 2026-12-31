// Shared by the two functions. Settings live in Vercel, never in this folder.
const site = () => (process.env.N8N_URL || '').replace(/\/$/, '');

async function ready(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const res = await fetch(site() + '/healthz/readiness', { signal: AbortSignal.timeout(Math.max(1000, end - Date.now())) });
      await res.text();
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}

module.exports = { site, ready, send };
