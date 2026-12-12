/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  blockState, canPeek, countedMinutes, formatMinutes, mascotState, recommendLimit,
  remainingMinutes, shouldNudgeWebtoon, streak, suggestLower, keptDay,
} from './rules.ts';

const u = { screenOnMin: 200, callMin: 10, fokkoFocusMin: 30, studyMin: 40 };

test('계산에서 통화·Fokko 집중·공부 앱을 뺀다', () => {
  assert.equal(countedMinutes(u), 120);
  assert.equal(remainingMinutes(u, 180), 60);
  assert.equal(remainingMinutes({ ...u, screenOnMin: 500 }, 180), 0);
});

test('마스코트 단계 50·75·90%, 집중 우선', () => {
  assert.equal(mascotState(89, 180), 'clear');
  assert.equal(mascotState(90, 180), 'wobbly');
  assert.equal(mascotState(135, 180), 'dizzy');
  assert.equal(mascotState(162, 180), 'reeling');
  assert.equal(mascotState(300, 180), 'reeling');
  assert.equal(mascotState(300, 180, true), 'focus');
});

test('추천 한계는 답보다 한 칸 낮게', () => {
  assert.equal(recommendLimit(240), 180);
  assert.equal(recommendLimit(120), 120);
  assert.equal(recommendLimit(600), 360);
});

test('7일 중 5일 지키면 한 칸 낮추기, 쉬는 중이면 없음', () => {
  const kept = [true, true, false, true, true, false, true];
  assert.equal(suggestLower(kept, 240), 180);
  assert.equal(suggestLower([true, true, true, true, false, false, false], 240), null);
  const now = new Date('2026-12-10');
  assert.equal(suggestLower(kept, 240, new Date('2026-12-12'), now), null);
  assert.equal(suggestLower(kept, 120), null);
});

test('한계와 같으면 지킨 날, 연속은 끝에서부터', () => {
  assert.equal(keptDay(180, 180), true);
  assert.equal(streak([true, false, true, true]), 2);
});

test('잠금 우선순위와 공부 앱 예외', () => {
  assert.equal(blockState({ isStudyApp: true, peeking: false, inSchedule: true, overLimit: true }), 'open');
  assert.equal(blockState({ isStudyApp: false, peeking: true, inSchedule: true, overLimit: true }), 'limit');
  assert.equal(blockState({ isStudyApp: false, peeking: true, inSchedule: true, overLimit: false }), 'peek');
  assert.equal(blockState({ isStudyApp: false, peeking: false, inSchedule: true, overLimit: false }), 'schedule');
  assert.equal(canPeek(2, false), true);
  assert.equal(canPeek(3, false), false);
  assert.equal(canPeek(0, true), false);
});

test('웹툰 연속: 간격 안에서 N화 이상', () => {
  const rule = { episodes: 3, gapMin: 10 };
  assert.equal(shouldNudgeWebtoon([0, 6, 13], rule), true);
  assert.equal(shouldNudgeWebtoon([0, 6, 30], rule), false);
  assert.equal(shouldNudgeWebtoon([0, 30, 36, 44], rule), true);
});

test('시간 표시, iOS는 약 + 15분 단위', () => {
  assert.equal(formatMinutes(100), '1시간 40분');
  assert.equal(formatMinutes(100, true), '약 1시간 30분');
  assert.equal(formatMinutes(45), '45분');
  assert.equal(formatMinutes(120), '2시간');
});

import { missionDone, mascotWithFocus } from './rules.ts';

test('오늘의 미션: 집중 ≥ 사용이면 완료, 같으면 완료', () => {
  assert.equal(missionDone(70, 70), true);
  assert.equal(missionDone(69, 70), false);
});

test('집중 25분마다 한 단계 회복, 미션 완료면 탱탱, 집중이 더 길면 칭찬', () => {
  assert.equal(mascotWithFocus(170, 180, 0), 'reeling');
  assert.equal(mascotWithFocus(170, 180, 50), 'wobbly');
  assert.equal(mascotWithFocus(200, 180, 30), 'dizzy');
  assert.equal(mascotWithFocus(60, 180, 60), 'clear');
  assert.equal(mascotWithFocus(60, 180, 61), 'praise');
  assert.equal(mascotWithFocus(0, 180, 0), 'clear');
  assert.equal(mascotWithFocus(60, 180, 0, true), 'focus');
});

import { bestRun } from './rules.ts';
test('bestRun: 가장 긴 연속', () => {
  assert.equal(bestRun([]), 0);
  assert.equal(bestRun([true, true, false, true, true, true, false]), 3);
  assert.equal(bestRun([false, false]), 0);
});
