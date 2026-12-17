/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays } from './records.ts';
import { MIN_WEEKS, SHIELD_START, applyResult, baselineFrom, challengePlus, FLOOR_MIN, firstWeekStart, forceWeek, judge, keepMode, levelOf, markSeen, missionIds, missionsOn, newRun, notices, noteScreen, settle, shortfalls, stamp, stampedOn, stampsNeed, targetAvg, unseen, weekEnd, type ChallengeRun, type DayFacts } from './challenge.ts';

const T0 = new Date(2026, 11, 14, 9, 0).getTime(); // 월요일 오전
const goals = { dailyMin: 25, limitMin: 180 };
const facts = (p: Partial<DayFacts> = {}): DayFacts => ({ focusMin: 0, fullFocus: 0, tasksDone: 0, screenMin: 100, final: false, ...p });

/** 이번 주 7일 모두 사용 min 분, 도장 n개 */
function week(r: ChallengeRun, min: number | null, stamps: number): ChallengeRun {
  let x = r;
  for (let i = 0; i < 7; i++) {
    const d = addDays(x.weekStart, i);
    x = noteScreen(x, d, min);
    if (i < stamps) x = stamp(x, d);
  }
  return x;
}

test('난이도: 주차가 오를수록 비율·도장·집중이 오른다', () => {
  assert.deepEqual(levelOf(1), { cutPct: 10, stamps: 4, focusPlus: 0 });
  assert.equal(levelOf(2).cutPct, 15);
  assert.equal(levelOf(4).cutPct, 20);
  assert.equal(levelOf(5).stamps, 6);
  assert.equal(levelOf(8).cutPct, 25);
  assert.equal(levelOf(40).cutPct, 30);
});

test('목표: 기준에서 비율만큼 줄이되 2시간 아래면 2시간 유지', () => {
  assert.equal(targetAvg(300, 1), 270);
  assert.equal(targetAvg(300, 9), 210);
  assert.equal(targetAvg(130, 2), FLOOR_MIN);
  assert.equal(keepMode(130, 2), true);
  assert.equal(keepMode(300, 1), false);
  assert.equal(targetAvg(null, 1), null);
  assert.equal(stampsNeed(null, 1), 6); // 아이폰 기준 없는 첫 주는 도장 6개
  assert.equal(stampsNeed(300, 1), 4);
});

test('기준값: 아는 날 5일 이상만 평균', () => {
  assert.equal(baselineFrom([100, 200, 300, 200, 200, null, null]), 200);
  assert.equal(baselineFrom([100, null, null, null, 300, null, 200]), null);
});

test('미션: 하루 목표 집중은 늘 들어가고 2개는 날마다 바뀐다, 못 재면 한계 지키기 빠짐', () => {
  const days = Array.from({ length: 6 }, (_, i) => missionIds(addDays(T0, i), true).join());
  assert.ok(days.every((d) => d.startsWith('focusGoal,')));
  assert.equal(new Set(days).size, 6);
  for (let i = 0; i < 6; i++) assert.ok(!missionIds(addDays(T0, i), false).includes('keepLimit'));
});

test('미션 상태: 2개 하면 도장, 한계 지키기는 하루가 끝나야 확정', () => {
  const day = [0, 1, 2, 3, 4, 5].map((i) => addDays(T0, i)).find((d) => missionIds(d, true).includes('keepLimit'))!;
  const ms = missionsOn(day, facts({ focusMin: 30 }), goals, 1, true);
  assert.equal(ms.find((m) => m.id === 'focusGoal')!.state, 'done');
  assert.equal(ms.find((m) => m.id === 'keepLimit')!.state, 'keeping');
  assert.equal(stampedOn(ms), false);
  const end = missionsOn(day, facts({ focusMin: 30, final: true }), goals, 1, true);
  assert.equal(end.find((m) => m.id === 'keepLimit')!.state, 'done');
  assert.equal(stampedOn(end), true);
  const over = missionsOn(day, facts({ focusMin: 30, screenMin: 200 }), goals, 1, true);
  assert.equal(over.find((m) => m.id === 'keepLimit')!.state, 'missed');
  // 3주차부터 집중 목표 +5분
  assert.equal(missionsOn(day, facts({ focusMin: 27 }), goals, 3, true)[0].state, 'todo');
});

test('첫 주: 정오 전에 사면 오늘, 뒤면 내일부터. 플러스는 산 순간부터 주 끝까지', () => {
  const am = newRun('t', 'android', 300, T0);
  assert.equal(am.weekStart, new Date(2026, 11, 14).getTime());
  const pm = newRun('t', 'android', 300, T0 + 6 * 3_600_000);
  assert.equal(pm.weekStart, new Date(2026, 11, 15).getTime());
  assert.equal(firstWeekStart(T0), am.weekStart);
  assert.equal(challengePlus(pm, T0 + 6 * 3_600_000), true);
  assert.equal(challengePlus(pm, weekEnd(pm)), false);
  assert.equal(challengePlus(null, T0), false);
});

test('판정: 도장과 스크린타임 둘 다 이뤄야 성공, 다음 주는 더 어렵다', () => {
  const r = newRun('t', 'android', 300, T0);
  const ok = judge(week(r, 260, 4));
  assert.equal(ok.ok, true);
  assert.equal(judge(week(r, 280, 7)).ok, false); // 줄이기 부족(목표 270)
  assert.equal(judge(week(r, 200, 3)).ok, false); // 도장 부족
  const next = applyResult(week(r, 260, 4), ok);
  assert.equal(next.week, 2);
  assert.equal(next.weekStart, weekEnd(r));
  assert.equal(next.status, 'active');
  assert.equal(targetAvg(next.baselineMin, next.week), 255); // 기준은 그대로, 비율만 15%
});

test('처음 방어권 1개: 1주차에 실패해도 2주차가 이어져 최소 2주, 또 실패하면 끝', () => {
  assert.equal(SHIELD_START, 1);
  assert.equal(MIN_WEEKS, 2);
  let r = newRun('t', 'android', 300, T0);
  assert.equal(r.shield, 1);
  r = settle(week(r, 299, 0), weekEnd(r)); // 1주 실패 → 방어권
  assert.equal(r.status, 'active');
  assert.equal(r.week, 2);
  assert.equal(r.shield, 0);
  assert.equal(r.results[0].shieldUsed, true);
  r = settle(week(r, 299, 7), weekEnd(r)); // 2주 실패 → 끝
  assert.equal(r.status, 'ended');
  assert.equal(r.best, 1);
  assert.equal(challengePlus(r, r.endedAt! - 1), false);
  assert.deepEqual(shortfalls(r.results[1]), ['폰 하루 평균 4시간 59분 · 목표 4시간 15분 이하']);
});

test('다시 참여하면 방어권도 1개로 새로 시작', () => {
  assert.equal(newRun('t2', 'android', 300, T0).shield, 1);
});

test('실패 방어권: 최대 1개 — 4주 연속 성공 때 이미 있으면 안 쌓이고, 없을 때만 1개', () => {
  let r = newRun('t', 'android', 600, T0);
  for (let i = 0; i < 4; i++) r = settle(week(r, 300, 7), weekEnd(r));
  assert.equal(r.week, 5);
  assert.equal(r.shield, 1); // 처음 1개 그대로, 더 쌓이지 않음
  assert.equal(r.results[3].shieldEarned, false);
  r = settle(week(r, 600, 0), weekEnd(r)); // 실패 → 방어권 씀
  assert.equal(r.status, 'active');
  assert.equal(r.shield, 0);
  assert.equal(r.results.at(-1)!.shieldUsed, true);
  assert.equal(r.clean, 0);
  for (let i = 0; i < 3; i++) r = settle(week(r, 300, 7), weekEnd(r));
  assert.equal(r.shield, 0); // 3주로는 아직
  r = settle(week(r, 300, 7), weekEnd(r));
  assert.equal(r.shield, 1); // 4주 연속 → 1개
  assert.equal(r.results.at(-1)!.shieldEarned, true);
  r = settle(week(r, 600, 0), weekEnd(r)); // 실패 → 씀
  r = settle(week(r, 600, 0), weekEnd(r)); // 또 실패 → 끝
  assert.equal(r.status, 'ended');
  assert.equal(r.best, 10);
});

test('측정이 빠진 주는 연속 기간에 한 번만 봐준다', () => {
  let r = newRun('t', 'ios', 300, T0);
  let w = week(r, 200, 5);
  w = { ...w, screens: Object.fromEntries(Object.entries(w.screens).slice(0, 4)) };
  const g = judge(w);
  assert.equal(g.ok, true);
  assert.equal(g.graceUsed, true);
  r = applyResult(w, g);
  let w2 = week(r, 200, 5);
  w2 = { ...w2, screens: Object.fromEntries(Object.entries(w2.screens).slice(0, 4)) };
  assert.equal(judge(w2).ok, false);
});

test('아이폰 기준 없는 첫 주: 도장 6개만 보고, 그 주 기록이 기준이 된다', () => {
  const r = newRun('t', 'ios', null, T0);
  assert.equal(judge(week(r, 400, 5)).ok, false);
  const next = settle(week(r, 400, 6), weekEnd(r));
  assert.equal(next.week, 2);
  assert.equal(next.baselineMin, 400);
});

test('사용 분은 더 큰 값만 남고(아이폰 덮어쓰기 대비), 도장은 지워지지 않는다', () => {
  let r = newRun('t', 'android', 300, T0);
  r = noteScreen(r, T0, 120);
  r = noteScreen(r, T0, 60);
  assert.equal(Object.values(r.screens)[0], 120);
  assert.equal(noteScreen(r, T0, null), r);
  r = stamp(r, T0);
  assert.equal(stamp(r, T0 + 3_600_000), r);
});

test('settle 은 며칠 안 켠 사이 지난 주를 차례로 판정하고, 여러 번 불러도 같다', () => {
  const r = newRun('t', 'android', 300, T0);
  const s1 = settle(r, addDays(r.weekStart, 20));
  assert.equal(s1.status, 'ended'); // 도장 0개 → 1주 실패(방어권) → 2주 실패 → 끝
  assert.equal(settle(s1, addDays(r.weekStart, 30)), s1);
  assert.equal(settle(r, T0 + 1000), r);
});

test('새 결과 알림: 본 뒤엔 다시 안 뜬다', () => {
  let r = forceWeek(newRun('t', 'android', 300, T0), true);
  assert.equal(r.results[0].forced, true);
  assert.equal(unseen(r).length, 1);
  r = markSeen(r);
  assert.equal(unseen(r).length, 0);
  r = markSeen(forceWeek(r, false)); // 방어권으로 이어 감
  r = forceWeek(r, false);
  assert.equal(r.status, 'ended');
  assert.equal(unseen(r).length, 1);
});

test('알림: 도장이 모자라면 마지막 날 아침, 판정 다음 날 아침', () => {
  const r = newRun('t', 'android', 300, T0);
  const n = notices(r, T0);
  assert.deepEqual(n.map((x) => x.id), ['challenge-eve', 'challenge-result']);
  assert.equal(n[0].at, addDays(r.weekStart, 6) + 9 * 3_600_000);
  assert.deepEqual(notices(week(r, 200, 4), T0).map((x) => x.id), ['challenge-result']);
  assert.deepEqual(notices({ ...r, status: 'ended' }, T0), []);
});
