import { put } from '@vercel/blob';
import { isBot, eventPath } from '../lib.js';

export async function POST(req) {
  const q = new URL(req.url).searchParams;
  if (!isBot(req) && q.get('s') !== 'me') {
    try {
      await put(eventPath('visit', q.get('f'), q.get('s')), '1', { access: 'private', contentType: 'text/plain' });
    } catch (e) { console.error('count failed', e); }
  }
  return new Response(null, { status: 204 });
}
