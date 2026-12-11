/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canLogWake, focusDays, nightRanges, settleGoal, sleepLockWindow, wakeWeek, wedgePath, weekStart } from './habits.ts';

const t = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime();
const MIN = 60_000;

test('잠 준비 잠금은 취침 60분 전부터 기상까지, 자정 넘김', () => {
  assert.deepEqual(sleepLockWindow(23 * 60, 7 * 60), { startMin: 22 * 60, endMin: 7 * 60 });
  assert.deepEqual(sleepLockWindow(30, 7 * 60), { startMin: 23 * 60 + 30, endMin: 7 * 60 });
});

test('밤 구간: 취침~기상, 진행 중인 밤은 지금까지, 이름은 저녁 요일', () => {
  const now = t(2026, 12, 12, 2, 0); // 토 새벽 2시
  const n = nightRanges(23 * 60, 7 * 60, 3, now);
  assert.equal(n.length, 3);
  const last = n[2];
  assert.equal(last.label, '금');
  assert.equal(last.from, t(2026, 12, 11, 23));
  assert.equal(last.to, now);
  assert.equal(n[1].to - n[1].from, 8 * 60 * MIN);
});

test('취침이 자정 뒤(00:30)면 다음 날 새벽으로 본다', () => {
  const now = t(2026, 12, 12, 12, 0); // 토 정오
  const n = nightRanges(30, 8 * 60, 1, now);
  assert.equal(n[0].from, t(2026, 12, 12, 0, 30));
  assert.equal(n[0].label, '금');
});

test('기상 버튼은 오늘 안 눌렀고 목표 -2h~+4h 사이에만', () => {
  const wake = 7 * 60;
  assert.equal(canLogWake([], wake, t(2026, 12, 12, 7, 10)), true);
  assert.equal(canLogWake([], wake, t(2026, 12, 12, 4, 0)), false);
  assert.equal(canLogWake([], wake, t(2026, 12, 12, 11, 30)), false);
  assert.equal(canLogWake([t(2026, 12, 12, 6, 50)], wake, t(2026, 12, 12, 7, 10)), false);
});

test('기상 규칙성: ±30분 안은 지킨 날, 기록 없는 날은 실패가 아니라 빈칸', () => {
  const now = t(2026, 12, 12, 9);
  const log = [t(2026, 12, 12, 7, 20), t(2026, 12, 11, 8, 0), t(2026, 12, 9, 6, 40)];
  const w = wakeWeek(log, 7 * 60, now);
  assert.equal(w.logged, 3);
  assert.equal(w.okDays, 2);
  assert.equal(w.avgDiff, Math.round((20 + 60 + 20) / 3));
  assert.equal(w.days[6].label, '오늘');
  assert.equal(w.days[5].min, 8 * 60);
  assert.equal(w.days[4].min, null);
});

test('주 시작은 월요일 0시', () => {
  assert.equal(weekStart(t(2026, 12, 12, 15)), t(2026, 12, 7)); // 토 → 월 7일
  assert.equal(weekStart(t(2026, 12, 13, 23)), t(2026, 12, 7)); // 일
  assert.equal(weekStart(t(2026, 12, 14, 0, 5)), t(2026, 12, 14)); // 월
});

test('집중한 날은 하루 단위로 센다(1분 미만 제외)', () => {
  const log = [
    { start: t(2026, 12, 7, 9), end: t(2026, 12, 7, 9, 25) },
    { start: t(2026, 12, 7, 20), end: t(2026, 12, 7, 20, 10) },
    { start: t(2026, 12, 8, 9), end: t(2026, 12, 8, 9, 0) + 30_000 },
    { start: t(2026, 12, 10, 9), end: t(2026, 12, 10, 9, 50) },
  ];
  assert.equal(focusDays(log, t(2026, 12, 7), t(2026, 12, 14)), 2);
});

test('주 N회 목표: 지난주 못 채우면 한 칸 낮춤, 채우면 그대로, 최소 1', () => {
  const now = t(2026, 12, 14, 10); // 월
  const lastWeek = t(2026, 12, 7);
  const two = [t(2026, 12, 8, 9), t(2026, 12, 10, 9)].map((s) => ({ start: s, end: s + 30 * MIN }));
  assert.deepEqual(settleGoal({ target: 4, week: lastWeek, lowered: false }, two, now), { target: 3, week: t(2026, 12, 14), lowered: true });
  assert.deepEqual(settleGoal({ target: 2, week: lastWeek, lowered: false }, two, now), { target: 2, week: t(2026, 12, 14), lowered: false });
  assert.equal(settleGoal({ target: 1, week: lastWeek, lowered: false }, [], now).target, 1);
  // 같은 주면 그대로, 처음이면 주만 맞춤
  const g = { target: 4, week: t(2026, 12, 14), lowered: true };
  assert.equal(settleGoal(g, [], now), g);
  assert.deepEqual(settleGoal({ target: 3, week: 0, lowered: false }, [], now), { target: 3, week: t(2026, 12, 14), lowered: false });
});

test('원형 타이머 부채꼴: 0이면 빈 경로, 반이면 작은 호', () => {
  assert.equal(wedgePath(100, 100, 50, 0), '');
  assert.match(wedgePath(100, 100, 50, 0.25), /A 50 50 0 0 1 150\.00 100\.00 Z$/);
  assert.match(wedgePath(100, 100, 50, 0.75), / 0 1 1 /);
});
