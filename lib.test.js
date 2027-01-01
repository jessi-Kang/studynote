import test from 'node:test';
import assert from 'node:assert/strict';
import { eventPath, tally, merge, months, isBot, day } from './lib.js';

const summarize = (p, today) => merge([tally(p)], today);
test('같은 사람이 두 번 누르면 누른 횟수 2, 사람 1', () => {
  const t = Date.parse('2027-01-02T16:00:00Z'); // 한국 시간 1월 3일 01시
  const p = [eventPath('cafe', 'youtube', 'abcdefgh12', t), eventPath('cafe', 'youtube', 'abcdefgh12', t + 1),
    eventPath('cafe', 'test', 'abcdefgh12', t), eventPath('cafe', '../x', '한글', t - 8 * 864e5), eventPath('visit', 'youtube', 'abcdefgh12', t)];
  const r = summarize(p, '2027-01-03');
  assert.deepEqual(r.items.cafe, { today: 2, week: 2, all: 3, people: 2 });
  assert.deepEqual(r.src.youtube, { visit: 1, click: 2 });
  assert.equal(r.src.other.click, 1);
});
test('7일은 오늘을 포함해 7일', () => {
  const at = d => `ev/${d}/cafe/x/none/${d}`;
  assert.equal(summarize([at('2027-01-04'), at('2027-01-03'), at('2027-01-10')], '2027-01-10').items.cafe.week, 2);
});
test('날짜는 UTC+9', () => assert.equal(day(Date.parse('2026-12-31T15:00:00Z')), '2027-01-01'));
test('미리보기 봇은 세지 않는다', () => {
  const r = ua => new Request('https://a.b', { headers: { 'user-agent': ua } });
  assert.ok(isBot(r('facebookexternalhit/1.1')));
  assert.ok(!isBot(r('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Instagram 400.0')));
});
test('저장한 달과 이번 달을 합쳐도 한 번에 센 값과 같다', () => {
  const at = (d, s = 'x', sid = 'none') => `ev/${d}/cafe/${s}/${sid}/${d}${s}`;
  const a = [at('2027-01-30'), at('2027-01-31', 'constructor')], b = [at('2027-02-01'), at('2027-02-02', 'ig')];
  const saved = JSON.parse(JSON.stringify(tally(a)));
  const r = merge([saved, tally(b)], '2027-02-02');
  assert.equal(JSON.stringify(r), JSON.stringify(merge([tally([...a, ...b])], '2027-02-02')));
  assert.deepEqual(r.items.cafe, { today: 1, week: 4, all: 4, people: 4 });
  assert.equal(r.src.constructor.click, 1);
  assert.equal(r.from['2027-02-02'].ig.click, 1);
  assert.equal(r.from['2027-01-30'].x.click, 1);
});
test('달 목록은 처음 달부터 이번 달까지', () => assert.deepEqual(months('2027-02-28'), ['2026-12', '2027-01', '2027-02']));
