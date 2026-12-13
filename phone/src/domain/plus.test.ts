/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyFreeLimits, canUse, lockLimit, perMonth, pickOffer, PLUS_PRODUCTS, plusFromPurchases, yearlySavingPct } from './plus.ts';

const nudges = { appHopping: true, videoSkipping: true, shortsReels: true, webtoon: true, level: 1 };

test('무료는 플러스 기능을 못 쓰고, 플러스는 다 쓴다', () => {
  for (const f of ['contentNudge', 'safari', 'unlimitedLocks', 'history', 'allRabbits'] as const) {
    assert.equal(canUse(f, false), false, f);
    assert.equal(canUse(f, true), true, f);
  }
  assert.equal(lockLimit(false), 2);
  assert.equal(lockLimit(true), Infinity);
});

test('구매: 산 것만 플러스, 결제 대기는 아님, 남의 상품은 무시', () => {
  assert.deepEqual(plusFromPurchases([]), { plus: false, plan: null });
  assert.deepEqual(plusFromPurchases([{ productId: PLUS_PRODUCTS.monthly, state: 'pending' }]), { plus: false, plan: null });
  assert.deepEqual(plusFromPurchases([{ productId: 'com.looinlabs.brainrot.lifetime', state: 'purchased' }]), { plus: false, plan: null });
  assert.deepEqual(plusFromPurchases([{ productId: PLUS_PRODUCTS.monthly, state: 'purchased' }]), { plus: true, plan: 'monthly' });
});

test('복원: 여러 개 가졌으면 평생 > 연 > 월', () => {
  const owned = [
    { productId: PLUS_PRODUCTS.monthly, state: 'purchased' as const },
    { productId: PLUS_PRODUCTS.lifetime, state: 'purchased' as const },
    { productId: PLUS_PRODUCTS.yearly, state: 'purchased' as const },
  ];
  assert.equal(plusFromPurchases(owned).plan, 'lifetime');
  assert.equal(plusFromPurchases(owned.slice(0, 1).concat(owned[2])).plan, 'yearly');
});

test('체험: 무료 체험 혜택이 있으면 그 토큰, 없으면(자격 없음) 기본 요금제', () => {
  const base = { paymentMode: 'pay-as-you-go', offerTokenAndroid: 'base' };
  const trial = { paymentMode: 'free-trial', offerTokenAndroid: 'trial' };
  assert.deepEqual(pickOffer([base, trial]), { token: 'trial', trial: true });
  assert.deepEqual(pickOffer([base]), { token: 'base', trial: false });
  assert.deepEqual(pickOffer([{ paymentMode: 'free-trial' }]), { token: null, trial: false }); // iOS 혜택은 토큰 없음
  assert.deepEqual(pickOffer([]), { token: null, trial: false });
});

test('무료 한도: 네이티브엔 잠금 2개·쇼츠/웹툰/영상 끔, 빠른 전환은 그대로. 플러스는 원본', () => {
  const s = { locked: ['a', 'b', 'c', 'd'], nudges };
  const free = applyFreeLimits(s, false);
  assert.deepEqual(free.locked, ['a', 'b']);
  assert.deepEqual(free.nudges, { appHopping: true, videoSkipping: false, shortsReels: false, webtoon: false, level: 1 });
  assert.deepEqual(s.locked, ['a', 'b', 'c', 'd']); // 원본은 안 바뀐다
  assert.equal(applyFreeLimits(s, true), s);
});

test('연 구독이 가장 이득: 월 3,900 × 12 대비 % 와 한 달 값', () => {
  assert.equal(yearlySavingPct(3900, 24000), 48); // 48.7% → 내림
  assert.equal(yearlySavingPct(null, 24000), null);
  assert.equal(yearlySavingPct(3900, 50000), null);
  assert.equal(perMonth(24000, true), 2000);
  assert.equal(perMonth(19.99, false), 1.66);
});
