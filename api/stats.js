import { timingSafeEqual, createHash } from 'node:crypto';
import { get, list, put } from '@vercel/blob';
import { SHEETS, tally, merge, months, day } from '../lib.js';

const h = s => createHash('sha256').update(s).digest();

async function count(month) {
  const paths = [];
  let cursor;
  do {
    const r = await list({ prefix: `ev/${month}-`, limit: 1000, cursor });
    for (const b of r.blobs) paths.push(b.pathname);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return tally(paths);
}
// 끝난 달은 한 번 세어 저장해 두고 다시 쓴다. 원래 기록은 지우지 않으므로 sum/을 비우면 다시 센다.
async function closed(month) {
  const path = `sum/${month}.json`, access = 'private';
  try {
    const r = await get(path, { access });
    if (r?.statusCode === 200) return await new Response(r.stream).json();
  } catch (e) { console.error('sum read failed', e); }
  const v = await count(month);
  try { await put(path, JSON.stringify(v), { access, contentType: 'application/json', allowOverwrite: true }); }
  catch (e) { console.error('sum write failed', e); }
  return v;
}

export async function GET(req) {
  const key = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const want = process.env.STATS_KEY;
  if (!want || !timingSafeEqual(h(key), h(want))) return Response.json({ error: 'key' }, { status: 401 });
  // 자정 직전에 누른 기록이 늦게 저장될 수 있어, 달이 바뀌고 하루가 지난 뒤에 저장한다.
  const today = day(), settled = day(Date.now() - 864e5).slice(0, 7);
  const parts = await Promise.all(months(today).map(m => m < settled ? closed(m) : count(m)));
  const names = Object.fromEntries(Object.entries(SHEETS).map(([k, v]) => [k, v.ko]));
  return Response.json({ names, ...merge(parts, today) }, { headers: { 'Cache-Control': 'no-store' } });
}
