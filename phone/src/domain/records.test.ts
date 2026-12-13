/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buckets, byTag, clampLen, goalProgress, goldenTime, heatLevel, minutesIn, monthGrid, NEW_FREEZE, periodRange, settleFreeze, streak, DEFAULT_GOALS, type Session } from './records.ts';

const at = (y: number, m: number, d: number, h = 9, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
const s = (start: number, min: number, extra: Partial<Session> = {}): Session => ({ start, end: start + min * 60_000, ...extra });

test('기간: 이번 주는 월요일부터, 지난달·작년 이름', () => {
  const now = at(2026, 12, 13); // 일요일
  assert.equal(new Date(periodRange('week', 0, now).from).getDate(), 7);
  assert.equal(periodRange('month', -1, now).label, '2026년 11월');
  assert.equal(periodRange('year', -1, now).label, '2025년');
  assert.equal(periodRange('day', -1, now).label, '어제');
  const m = periodRange('month', 0, now);
  assert.equal(buckets('month', m.from, m.to).length, 31);
  assert.equal(buckets('day', ...[periodRange('day', 0, now)].map((r) => [r.from, r.to]).flat() as [number, number]).length, 24);
});

test('기간 밖으로 걸친 집중은 잘라서 센다', () => {
  const log = [s(at(2026, 12, 13, 23, 50), 30)];
  assert.equal(minutesIn(log, at(2026, 12, 14, 0), at(2026, 12, 15, 0)), 20);
});

test('태그별: 많은 것 앞, 태그 없음은 null', () => {
  const log = [s(at(2026, 12, 1), 25, { tag: 'a' }), s(at(2026, 12, 2), 50, { tag: 'b' }), s(at(2026, 12, 3), 10)];
  assert.deepEqual(byTag(log, at(2026, 12, 1, 0), at(2026, 12, 31, 0)).map((x) => [x.tag, x.minutes]), [['b', 50], ['a', 25], [null, 10]]);
});

test('달력: 월요일 시작, 진하기 4단계', () => {
  const grid = monthGrid([s(at(2026, 12, 1), 60)], at(2026, 12, 1, 0)); // 12/1 화요일
  assert.equal(grid[0], null);
  assert.equal(grid[1]?.date, 1);
  assert.equal(grid[1]?.level, 3);
  assert.equal(grid.length % 7, 0);
  assert.deepEqual([0, 10, 25, 50, 100].map(heatLevel), [0, 1, 2, 3, 4]);
});

test('골든타임: 가장 많이 한 연속 2시간', () => {
  const log = [s(at(2026, 12, 1, 20, 30), 60), s(at(2026, 12, 2, 21), 50), s(at(2026, 12, 3, 9), 25)];
  const g = goldenTime(log, at(2026, 12, 1, 0), at(2026, 12, 31, 0));
  assert.equal(g.hours[20], 30);
  assert.equal(g.best?.start, 20);
  assert.equal(g.best?.minutes, 110);
  assert.equal(goldenTime([], 0, 1).best, null);
});

test('연속: 오늘 안 했으면 어제까지, 그만둔 집중은 안 침', () => {
  const log = [s(at(2026, 12, 11), 25), s(at(2026, 12, 12), 25), s(at(2026, 12, 13), 25, { done: false })];
  assert.equal(streak(log, NEW_FREEZE, at(2026, 12, 13, 20)), 2);
  assert.equal(streak(log, NEW_FREEZE, at(2026, 12, 14, 20)), 0);
});

test('프리즈: 빠진 하루를 메우고, 처음엔 지난 날을 소급하지 않는다', () => {
  const log = [s(at(2026, 12, 10), 25), s(at(2026, 12, 11), 25), s(at(2026, 12, 13), 25)];
  const first = settleFreeze(NEW_FREEZE, log, DEFAULT_GOALS, at(2026, 12, 12, 20)); // 12/12 아직 안 함, 지난 날 소급 없음
  assert.equal(first.count, 1);
  const next = settleFreeze(first, log, DEFAULT_GOALS, at(2026, 12, 13, 20)); // 12/12 빠짐 → 프리즈 사용
  assert.equal(next.count, 0);
  assert.equal(streak(log, next, at(2026, 12, 13, 20)), 3); // 메운 날은 이어 주기만, 세지는 않는다(옛 규칙)
  assert.equal(settleFreeze(next, log, DEFAULT_GOALS, at(2026, 12, 13, 21)), next); // 다시 불러도 같다
});

test('프리즈: 주 목표를 채우면 1개(최대 2), 같은 주엔 한 번', () => {
  const now = at(2026, 12, 9, 20); // 수요일
  const log = [s(at(2026, 12, 7), 100), s(at(2026, 12, 8), 30)];
  const a = settleFreeze({ ...NEW_FREEZE, through: at(2026, 12, 8, 0) }, log, DEFAULT_GOALS, now);
  assert.equal(a.count, 2);
  assert.equal(settleFreeze({ ...a, count: 1 }, log, DEFAULT_GOALS, now).count, 1);
  assert.equal(goalProgress(log, DEFAULT_GOALS, now).weekDone, true);
});

test('집중 길이는 5분 단위 10~180', () => {
  assert.deepEqual([3, 12, 13, 200].map(clampLen), [10, 10, 15, 180]);
});
