{
const $ = i => document.getElementById(i);
// 링크에 붙인 표시(?f=)와, 표시 없이 온 방문의 이전 사이트 이름
const SRC = {yt: '유튜브 채널', 'yt-post': '유튜브 게시글', 'yt-comment': '유튜브 댓글', youtube: '유튜브 다른 곳', ig: '인스타 프로필', instagram: '인스타 다른 곳',
  x: 'X 글', direct: '직접 접속', other: '다른 사이트'};
const el = (t, x, p) => { const e = document.createElement(t); if (x != null) e.textContent = x; p?.append(e); return e; };
const table = (title, head, rows, to = $('out')) => {
  if (title) el('h2', title, to);
  const t = el('table', null, to), h = el('tr', null, el('thead', null, t)), b = el('tbody', null, t);
  head.forEach(x => el('th', x, h).scope = 'col');
  rows.forEach(r => { const tr = el('tr', null, b); r.forEach((x, i) => i === 1 ? el('b', x, el('td', null, tr)) : el('td', x, tr)); });
};
// 일, 주(월요일 시작), 월로 묶는다. 날짜 계산은 UTC로만 해서 여는 곳의 시간대와 상관없다.
let data, unit = 'd';
try { unit = {w: 'w', m: 'm'}[localStorage.u] || 'd'; } catch {}
const iso = t => t.toISOString().slice(0, 10), md = s => +s.slice(5, 7) + '/' + +s.slice(8);
const start = (s, u) => { const t = new Date(s); if (u === 'w') t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7); if (u === 'm') t.setUTCDate(1); return iso(t); };
const move = (s, u, n) => { const t = new Date(s); u === 'm' ? t.setUTCMonth(t.getUTCMonth() + n) : t.setUTCDate(t.getUTCDate() + n * (u === 'w' ? 7 : 1)); return iso(t); };
function period(u) {
  unit = u; try { localStorage.u = u; } catch {}
  document.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.u === u));
  const ids = Object.keys(data.names), sum = {}, first = start(Object.keys(data.days).sort()[0] || data.today, u);
  for (const [k, v] of Object.entries(data.days)) { const g = sum[start(k, u)] ??= {}; for (const i in v) g[i] = (g[i] || 0) + v[i]; }
  // 기록이 없는 기간도 0으로 넣어 흐름이 끊기지 않는다.
  const keys = []; for (let k = start(data.today, u); k >= first; k = move(k, u, -1)) keys.push(k);
  const clicks = k => ids.reduce((a, i) => a + (sum[k]?.[i] || 0), 0);
  const n = u === 'd' ? 14 : 12, show = Array.from({length: n}, (_, i) => move(start(data.today, u), u, i - n + 1));
  const top = Math.max(1, ...show.map(clicks));
  $('bars').textContent = $('labs').textContent = ''; $('labs').className = u === 'm' ? '' : 'alt';
  show.forEach(k => { const c = clicks(k), b = el('div', k < first ? '' : c, $('bars')); el('i', null, b).style.height = c / top * 85 + '%';
    el('span', u === 'm' ? +k.slice(5, 7) + '월' : md(k), $('labs')); });
  $('ptab').textContent = '';
  table('', ['', '클릭', '방문', ...ids.map(i => data.names[i])], keys.slice(0, u === 'd' ? 30 : u === 'w' ? 53 : 999).map(k =>
    [u === 'm' ? `${k.slice(0, 4)}.${+k.slice(5, 7)}` : u === 'w' ? `${md(k)}~${md(move(k, 'd', 6))}` : md(k), clicks(k), sum[k]?.visit || 0, ...ids.map(i => sum[k]?.[i] || 0)]), $('ptab'));
}
$('seg').addEventListener('click', e => e.target.dataset.u && period(e.target.dataset.u));
async function load(key) {
  $('out').textContent = ''; $('f').hidden = true; $('msg').textContent = '불러오는 중';
  let r;
  try { r = await fetch('/api/stats', {headers: {Authorization: 'Bearer ' + key}}); } catch {}
  if (r?.status === 401) { $('f').hidden = false; $('msg').textContent = key ? '열쇠가 맞지 않아요.' : '열쇠를 넣어 주세요.'; return; }
  if (!r?.ok) { $('msg').textContent = '숫자를 불러오지 못했어요. 새로고침해 주세요.'; return; }
  try { localStorage.k = key; localStorage.nc = 1; } catch {}
  const d = await r.json(), z = {today: 0, week: 0, all: 0, people: 0}, ids = Object.keys(d.names);
  $('msg').textContent = `${d.today} 기준. 이 화면을 연 브라우저의 방문과 클릭은 세지 않아요.`;
  const row = (n, x = z) => [n, x.all, x.people, x.week, x.today];
  table('편별 클릭', ['', '전체', '사람', '7일', '오늘'], ids.map(i => row(d.names[i], d.items[i])));
  table('페이지 방문', ['', '전체', '사람', '7일', '오늘'], [row('방문', d.items.visit)]);
  const s = Object.entries(d.src).sort((a, b) => b[1].click - a[1].click);
  if (s.length) table('들어온 곳', ['', '클릭', '방문'], s.map(([k, v]) => [Object.hasOwn(SRC, k) ? SRC[k] : k, v.click, v.visit]));
  data = d; $('per').hidden = false; period(unit);
}
$('f').addEventListener('submit', e => { e.preventDefault(); load($('k').value.trim()); });
let k = location.hash.slice(1);
if (k) history.replaceState(null, '', '/stats'); else try { k = localStorage.k || ''; } catch {}
load(k);
}
