import { ready, answer } from '@/lib/n8n';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  return answer(200, { awake: await ready(40000) });
}
