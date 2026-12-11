/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOTIVATION } from '../content/motivation.ts';
import { lineOf, notifSlots, planNotifications } from './motivation.ts';

const t = (d: number, h = 9) => new Date(2026, 11, d, h).getTime();

test('문구는 묶음 6개, 모두 합쳐 60개 이상, 묶음마다 7개 넘게', () => {
  const groups = Object.values(MOTIVATION);
  assert.equal(groups.length, 6);
  assert.ok(groups.flat().length >= 60);
  for (const g of groups) assert.ok(g.length > 7);
});

test('같은 날엔 같은 문구, 7일 안에 같은 문구 반복 없음(모든 묶음)', () => {
  for (const g of Object.keys(MOTIVATION) as (keyof typeof MOTIVATION)[]) {
    assert.equal(lineOf(g, t(12, 7)), lineOf(g, t(12, 23)));
    for (let start = 1; start <= 20; start++) {
      const week = Array.from({ length: 7 }, (_, i) => lineOf(g, t(start + i)));
      assert.equal(new Set(week).size, 7, `${g} ${start}일부터`);
    }
  }
});

test('알림 칸: 0회 없음, 1회 아침, 3회 아침·오후·밤', () => {
  assert.deepEqual(notifSlots(0, 480, 1320), []);
  assert.deepEqual(notifSlots(1, 480, 1320).map((s) => s.group), ['morning']);
  assert.deepEqual(notifSlots(3, 480, 1320).map((s) => s.min), [480, 960, 1320]);
});

test('알림 계획: 꺼져 있으면 없음, 지난 시각은 빼고 7일치, 문구는 그날 문구', () => {
  assert.deepEqual(planNotifications({ on: false, count: 1, atMin: 480 }, 1320, t(12, 10)), []);
  const p = planNotifications({ on: true, count: 1, atMin: 480 }, 1320, t(12, 10));
  assert.equal(p.length, 6); // 오늘 8시는 지남
  assert.equal(p[0].at, t(13, 8));
  assert.equal(p[0].line, lineOf('morning', t(13, 8)));
  assert.equal(planNotifications({ on: true, count: 2, atMin: 480 }, 1320, t(12, 10)).length, 13);
});
