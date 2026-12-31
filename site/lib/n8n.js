// Shared by the server routes. Settings live in Vercel, never in this folder.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const site = () => (process.env.N8N_URL || '').replace(/\/$/, '');
const secret = () => process.env.ROVELA_WEBSITE_SECRET || '';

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
export const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const sorry = () => answer(502, { message: "Your message didn't go through. Try again, or call 0812 683 2604." });

// Reads a form post from our own pages. Returns { body } or { refused }.
export async function readPost(request) {
  let from = '';
  try { from = new URL(request.headers.get('origin')).host; } catch {}
  if (!from || from !== request.headers.get('host')) return { refused: answer(403, { message: 'Please use the form on our website.' }) };
  if (Number(request.headers.get('content-length')) > 100000) return { refused: answer(413, { message: 'That message is too long.' }) };
  let body;
  try { body = await request.json(); } catch {}
  return { body: body && typeof body === 'object' && !Array.isArray(body) ? body : {} };
}

// Slows down one visitor sending many messages. Each copy of the server counts on its own, so it is a brake, not a wall.
export function limiter(most) {
  const recent = new Map();
  return (request) => {
    const ip = request.headers.get('x-real-ip') || '';
    const now = Date.now();
    if (recent.size > 2000) recent.clear();
    const times = (recent.get(ip) || []).filter((t) => now - t < 600000);
    times.push(now);
    recent.set(ip, times);
    return times.length > most ? answer(429, { message: "You've sent a few messages already. Please wait ten minutes, or call 0812 683 2604." }) : null;
  };
}

export async function callN8n(path, body) {
  if (!site() || !secret()) throw new Error('settings missing');
  if (!(await ready(25000))) throw new Error('n8n is not awake');
  const end = Date.now() + 10000;
  for (;;) {
    const res = await fetch(`${site()}/webhook/${path}`, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'content-type': 'application/json', 'x-rovela-key': secret() },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25000),
    });
    // A copy of n8n that is still starting doesn't know the address yet and answers 404. It has not read the message, so sending again is safe.
    if (res.status !== 404 || Date.now() > end) return res;
    await res.text();
    await new Promise((r) => setTimeout(r, 1500));
  }
}

// The website never shows long dashes, so take them out of automatic replies too.
const noDashes = (v) => String(v ?? '').replace(/(\d)\s*[\u2013\u2014]\s*(?=\d)/g, '$1 to ').replace(/\s*[\u2013\u2014]\s*/g, ', ');

// How keen we think someone is stays inside the agency. Never send priority or summary to the visitor.
export function forVisitor(data) {
  const u = data.understood || {};
  const understood = {};
  if (data.handled_by === 'gemini') for (const k of ['intent', 'property_type', 'location', 'bedrooms', 'budget', 'timeline']) understood[k] = noDashes(u[k]);
  return { reply: noDashes(data.reply), understood };
}

// A signed pass, valid for one day, that lets a visitor continue their own chat and nobody else's.
const DAY = 86400000;
const sign = (id, end) => createHmac('sha256', secret()).update(`rovela-chat:${id}:${end}`).digest('base64url');
export function chatPass(id) {
  if (!Number.isInteger(id)) return '';
  const end = Date.now() + DAY;
  return `${id}.${end}.${sign(id, end)}`;
}
export function readChatPass(pass) {
  const [, id, end, mark] = /^(\d{1,15})\.(\d{13})\.([\w-]{43})$/.exec(typeof pass === 'string' ? pass : '') || [];
  if (!mark || !secret() || Number(end) < Date.now()) return 0;
  return timingSafeEqual(Buffer.from(mark), Buffer.from(sign(id, end))) ? Number(id) : 0;
}
