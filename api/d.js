import { put } from '@vercel/blob';
import { waitUntil } from '@vercel/functions';
import { SHEETS, driveUrl, isBot, eventPath } from '../lib.js';

const refSrc = r => /youtube|youtu\.be/.test(r) ? 'youtube' : /instagram/.test(r) ? 'instagram'
  : /\/\/t\.co|twitter|\/\/x\.com/.test(r) ? 'x' : r ? 'other' : 'direct';

export function GET(req) {
  const q = new URL(req.url).searchParams;
  const id = q.get('id');
  if (!Object.hasOwn(SHEETS, id)) return Response.redirect(new URL('/', req.url), 302);
  const s = q.get('s');
  // 저장이 실패하거나 늦어도 파일은 바로 열린다.
  if (s !== 'me' && !isBot(req)) {
    const src = q.get('f') || refSrc(req.headers.get('referer') || '');
    waitUntil(put(eventPath(id, src, s), '1', { access: 'private', contentType: 'text/plain' })
      .catch(e => console.error('count failed', e)));
  }
  return new Response(null, { status: 302, headers: {
    Location: driveUrl(id), 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
}
export const HEAD = req => {
  const id = new URL(req.url).searchParams.get('id');
  return new Response(null, { status: 302, headers: {
    Location: Object.hasOwn(SHEETS, id) ? driveUrl(id) : '/', 'Cache-Control': 'no-store' } });
};
