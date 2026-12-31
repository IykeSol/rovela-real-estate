// Shared by the two server routes. Settings live in Vercel, never in this folder.
export const site = () => (process.env.N8N_URL || '').replace(/\/$/, '');

export async function ready(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const res = await fetch(site() + '/healthz/readiness', { cache: 'no-store', signal: AbortSignal.timeout(Math.max(1000, end - Date.now())) });
      await res.text();
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

export const answer = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
