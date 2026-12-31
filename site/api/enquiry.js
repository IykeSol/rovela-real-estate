const { site, ready, send } = require('./_n8n');

// Slows down one visitor sending many messages. Each copy of this function counts on its own, so it is a brake, not a wall.
const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  if (recent.size > 2000) recent.clear();
  const times = (recent.get(ip) || []).filter((t) => now - t < 600000);
  times.push(now);
  recent.set(ip, times);
  return times.length > 6;
}

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
// The website never shows long dashes, so take them out of AI text too.
const noDashes = (v) => String(v ?? '').replace(/(\d)\s*[–—]\s*(?=\d)/g, '$1 to ').replace(/\s*[–—]\s*/g, ', ');
const sorry = "Your message didn't go through. Try again, or call 0812 683 2604.";

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { message: 'Not allowed.' });
  let from = '';
  try { from = new URL(req.headers.origin).host; } catch {}
  if (from !== req.headers.host) return send(res, 403, { message: 'Please use the form on our website.' });

  let b;
  try { b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch {}
  if (!b || typeof b !== 'object' || Array.isArray(b)) return send(res, 400, { message: 'Check your name, email and message.' });
  const lead = { name: text(b.name, 100), email: text(b.email, 200), phone: text(b.phone, 40), message: text(b.message, 1500), website: text(b.website, 200) };
  if (lead.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) || lead.message.length < 10 || lead.website)
    return send(res, 400, { message: 'Check your name, email and message.' });

  const ip = String(req.headers['x-real-ip'] || req.socket?.remoteAddress || '');
  if (tooMany(ip)) return send(res, 429, { message: "You've sent a few messages already. Please wait ten minutes, or call 0812 683 2604." });

  try {
    if (!site() || !process.env.ROVELA_WEBSITE_SECRET) throw new Error('settings missing');
    if (!(await ready(30000))) throw new Error('n8n is not awake');
    const reply = await fetch(site() + '/webhook/rovela-enquiry', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-rovela-key': process.env.ROVELA_WEBSITE_SECRET },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(25000),
    });
    if (reply.status === 400) return send(res, 400, { message: 'Check your name, email and message.' });
    if (!reply.ok) throw new Error('n8n answered ' + reply.status);
    const data = await reply.json();
    if (!data.reply) throw new Error('no reply text');
    // How keen we think someone is stays inside the agency. Never send priority or summary to the visitor.
    const u = data.understood || {};
    const understood = {};
    if (data.handled_by === 'gemini') for (const k of ['intent', 'property_type', 'location', 'bedrooms', 'budget', 'timeline']) understood[k] = noDashes(u[k]);
    send(res, 200, { reply: noDashes(data.reply), understood });
  } catch (error) {
    console.error('enquiry failed:', error.message); // no visitor details in the logs
    send(res, 502, { message: sorry });
  }
};
