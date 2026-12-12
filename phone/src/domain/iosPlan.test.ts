/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lockNow, mergeWindows, minInterval, nudgeSteps, opensInLastMinute, planSchedules, reachedOn, scheduleActive, thresholds, webtoonEvery, WEEK } from './iosPlan.ts';

const night = { startMin: 23 * 60, endMin: 7 * 60, days: [0, 1, 2, 3, 4, 5, 6], enabled: true };

test('매일 같은 잠금 시간은 반복 감시 하나로', () => {
  const p = planSchedules([night]);
  assert.equal(p.monitors.length, 1);
  assert.deepEqual(p.monitors[0].start, { hour: 23, minute: 0 });
  assert.equal(p.dailyReset, false); // 0시가 잠금 안이라 0시에 풀지 않는다
});

test('겹치거나 주를 넘기는 구간은 합친다', () => {
  assert.deepEqual(mergeWindows([{ start: 0, end: 100 }, { start: 50, end: 200 }]), [{ start: 0, end: 200 }]);
  assert.deepEqual(mergeWindows([{ start: WEEK - 10, end: WEEK + 20 }, { start: 10, end: 30 }]), [{ start: WEEK - 10, end: WEEK + 30 }]);
});

test('잠금 시간 안·집중 중·한계 도달이면 지금 잠금', () => {
  const sun2300 = new Date(2026, 11, 13, 23, 30).getTime(); // 일요일
  assert.equal(scheduleActive([night], new Date(sun2300)), true);
  const noon = new Date(2026, 11, 13, 12, 0).getTime();
  assert.equal(lockNow({ schedules: [night], limitMin: 120, usedMin: 60, focusUntil: 0, now: noon }).block, false);
  assert.equal(lockNow({ schedules: [night], limitMin: 120, usedMin: 60, focusUntil: noon + 60_000, now: noon }).block, true);
  const r = lockNow({ schedules: [], limitMin: 120, usedMin: 120, focusUntil: 0, now: noon });
  assert.equal(r.limitReached, true);
  assert.equal(r.holdEndsUntil, new Date(2026, 11, 14).getTime());
});

test('짧은 집중도 감시 15분을 맞추되 끝은 그대로', () => {
  const now = 1_000_000_000_000;
  const w = minInterval(now, now + 5 * 60_000);
  assert.equal(w.end - w.start, 15 * 60_000);
  assert.equal(w.end, now + 5 * 60_000);
  assert.deepEqual(minInterval(now, now + 30 * 60_000), { start: now, end: now + 30 * 60_000 });
});

test('임계값·쇼츠·웹툰 간격', () => {
  assert.deepEqual(thresholds(60).slice(0, 5), [15, 30, 45, 60, 90]);
  assert.deepEqual(nudgeSteps(15, 60), [15, 30, 45, 60]);
  assert.equal(webtoonEvery(3), 12);
  const day = new Date(2026, 11, 13).getTime();
  assert.equal(reachedOn([{ name: 't30', at: day + 1 }, { name: 't45', at: day + 2 }, { name: 's15', at: day + 3 }], 't', day), 45);
  assert.equal(reachedOn([{ name: 't30', at: day - 1 }], 't', day), null);
});

test('최근 1분 안 앱 열기 횟수', () => {
  assert.equal(opensInLastMinute([0, 50_000, 70_000, 100_000], 100_000), 3);
});
