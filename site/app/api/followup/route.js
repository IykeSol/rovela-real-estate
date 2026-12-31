import { answer, callN8n, forVisitor, limiter, readChatPass, readPost, sorry, text } from '@/lib/n8n';

export const maxDuration = 60;

const tooMany = limiter(20);
const closed = () => answer(409, { closed: true, message: 'This chat has ended.' });

export async function POST(request) {
  const { body: b, refused } = await readPost(request);
  if (refused) return refused;
  const message = text(b.message, 1500);
  if (!message) return answer(400, { message: 'Type your answer first.' });
  const lead_id = readChatPass(b.chat);
  if (!lead_id) return closed();
  const slow = tooMany(request);
  if (slow) return slow;

  try {
    const res = await callN8n('rovela-followup', { lead_id, message });
    if (res.status === 409) return closed();
    if (!res.ok) throw new Error('n8n answered ' + res.status);
    const data = await res.json();
    if (!data.reply) throw new Error('no reply text');
    return answer(200, forVisitor(data));
  } catch (error) {
    console.error('follow-up failed:', error.message); // no visitor details in the logs
    return sorry();
  }
}
