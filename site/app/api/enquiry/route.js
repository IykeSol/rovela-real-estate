import { answer, callN8n, chatPass, forVisitor, limiter, readPost, sorry, text } from '@/lib/n8n';

export const maxDuration = 60;

const tooMany = limiter(6);
const incomplete = () => answer(400, { message: 'Check your name, email and message.' });

export async function POST(request) {
  const { body: b, refused } = await readPost(request);
  if (refused) return refused;
  const lead = { name: text(b.name, 100), email: text(b.email, 200), phone: text(b.phone, 40), message: text(b.message, 1500), website: text(b.website, 200) };
  if (lead.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email) || lead.message.length < 10 || lead.website) return incomplete();
  const slow = tooMany(request);
  if (slow) return slow;

  try {
    const res = await callN8n('rovela-enquiry', lead);
    if (res.status === 400) return incomplete();
    if (!res.ok) throw new Error('n8n answered ' + res.status);
    const data = await res.json();
    if (!data.reply) throw new Error('no reply text');
    return answer(200, { ...forVisitor(data), chat: chatPass(data.lead_id) });
  } catch (error) {
    console.error('enquiry failed:', error.message); // no visitor details in the logs
    return sorry();
  }
}
