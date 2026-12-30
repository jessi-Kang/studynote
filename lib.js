// 학습지 목록과 집계 규칙. 새 편은 SHEETS에 한 줄, public/index.html에 카드 하나를 더한다.
export const SHEETS = {
  shokudo: { drive: '1tLyzLr1aFmRUs6AiWSlvP1RiZXHMaFDC', ko: '식당 편' },
  drama: { drive: '14J2kUP_1bGqTfKl9HalemLKFnmDQ4PrG', ko: '드라마 편' },
  cafe: { drive: '1zN3CbVmN0K6HXWCNJIauIvPozNzvxUjI', ko: '카페 편' },
  note: { drive: '1YBEBmQAfPQWHbuDXqYKuKWmTlqMUHFou', ko: '한국어 노트' },
  study: { drive: '19m455zBzJ7-xBYwYpT0G6eNDVMYc4lPT', ko: '학습 노트' },
};
export const driveUrl = id => `https://drive.google.com/file/d/${SHEETS[id].drive}/view`;

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|curl|wget|python|headless|monitor|lighthouse/i;
export const isBot = req => {
  const ua = req.headers.get('user-agent') || '';
  return !ua || BOT.test(ua) || /prefetch|prerender/i.test(
    (req.headers.get('sec-purpose') || '') + (req.headers.get('purpose') || ''));
};

export const cleanSrc = s => /^[a-z0-9-]{1,20}$/.test(s || '') ? s : 'other';
export const cleanSid = s => /^[a-z0-9]{8,16}$/.test(s || '') ? s : 'none';
// 한국과 일본은 시간대가 같아 날짜를 UTC+9로 끊는다.
export const day = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);

// 기록 한 건 = 빈 파일 하나. 필요한 값은 이름에 모두 들어 있어 동시에 눌러도 서로 덮어쓰지 않는다.
export const eventPath = (item, src, sid, t = Date.now()) =>
  `ev/${day(t)}/${item}/${cleanSrc(src)}/${cleanSid(sid)}/${t.toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function summarize(paths, today = day()) {
  const from7 = day(Date.parse(today) - 9 * 3600e3 - 6 * 864e5);
  const mk = () => ({ today: 0, week: 0, all: 0, people: new Set() });
  const items = {}, days = {}, src = {};
  for (const p of paths) {
    const [, d, item, s, sid, id] = p.split('/');
    if (!id || s === 'test') continue; // ?f=test로 연 시험 클릭은 뺀다
    const r = items[item] ??= mk();
    r.all++;
    if (d === today) r.today++;
    if (d >= from7) r.week++;
    // 번호가 없는 클릭은 서로 다른 사람으로 센다.
    r.people.add(sid === 'none' ? id : sid);
    (days[d] ??= {})[item] = (days[d][item] || 0) + 1;
    const g = src[s] ??= { visit: 0, click: 0 };
    g[item === 'visit' ? 'visit' : 'click']++;
  }
  for (const r of Object.values(items)) r.people = r.people.size;
  return { today, items, days, src };
}
