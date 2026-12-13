/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeklyHistory } from './history.ts';

const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime();
const s = (start: number, min: number) => ({ start, end: start + min * 60_000 });

test('기록이 없으면 빈 목록', () => {
  assert.deepEqual(weeklyHistory([], at(2026, 12, 13)), []);
});

test('주 단위로 묶고 최근 주가 앞, 빈 주도 남긴다', () => {
  const now = at(2026, 12, 13); // 일요일 → 이번 주 월 12/7
  const log = [s(at(2026, 11, 23), 25), s(at(2026, 11, 24), 50), s(at(2026, 12, 8), 25), s(at(2026, 12, 8, 15), 10)];
  const rows = weeklyHistory(log, now);
  assert.equal(rows.length, 3); // 12/7, 11/30(빈 주), 11/23
  assert.equal(new Date(rows[0].start).getDate(), 7);
  assert.deepEqual([rows[0].sessions, rows[0].minutes, rows[0].days], [2, 35, 1]);
  assert.deepEqual([rows[1].sessions, rows[1].minutes], [0, 0]);
  assert.deepEqual([rows[2].sessions, rows[2].minutes, rows[2].days], [2, 75, 2]);
});
