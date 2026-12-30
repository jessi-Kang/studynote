import { timingSafeEqual, createHash } from 'node:crypto';
import { list } from '@vercel/blob';
import { SHEETS, summarize } from '../lib.js';

const h = s => createHash('sha256').update(s).digest();

export async function GET(req) {
  const key = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const want = process.env.STATS_KEY;
  if (!want || !timingSafeEqual(h(key), h(want))) return Response.json({ error: 'key' }, { status: 401 });
  const paths = [];
  let cursor;
  do {
    const r = await list({ prefix: 'ev/', limit: 1000, cursor });
    for (const b of r.blobs) paths.push(b.pathname);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  const names = Object.fromEntries(Object.entries(SHEETS).map(([k, v]) => [k, v.ko]));
  return Response.json({ names, ...summarize(paths) }, { headers: { 'Cache-Control': 'no-store' } });
}
