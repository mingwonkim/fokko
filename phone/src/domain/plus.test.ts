/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyFreeLimits, canUse, dayKey, devPlus, fallbackKrw, iosNudgeCaps, launchSale, LAUNCH_SALE, lockLimit, nudgeAllowed, perMonth, pickOffer, PLUS_PRODUCTS, plusFromPurchases, yearlySavingPct } from './plus.ts';

const nudges = { appHopping: true, videoSkipping: true, shortsReels: true, webtoon: true, level: 1 };

test('무료는 플러스 기능을 못 쓰고, 플러스는 다 쓴다', () => {
  for (const f of ['contentNudge', 'safari', 'unlimitedLocks', 'history', 'allRabbits'] as const) {
    assert.equal(canUse(f, false), false, f);
    assert.equal(canUse(f, true), true, f);
  }
  assert.equal(lockLimit(false), 3);
  assert.equal(lockLimit(true), Infinity);
});

test('구매: 산 것만 플러스, 결제 대기는 아님, 남의 상품은 무시', () => {
  assert.deepEqual(plusFromPurchases([]), { plus: false, plan: null });
  assert.deepEqual(plusFromPurchases([{ productId: PLUS_PRODUCTS.monthly, state: 'pending' }]), { plus: false, plan: null });
  assert.deepEqual(plusFromPurchases([{ productId: 'com.looinlabs.brainrot.lifetime', state: 'purchased' }]), { plus: false, plan: null });
  assert.deepEqual(plusFromPurchases([{ productId: PLUS_PRODUCTS.monthly, state: 'purchased' }]), { plus: true, plan: 'monthly' });
  // 챌린지 참여권은 가진 구매로 남아 있어도(안드로이드는 끝날 때 소모) 플러스 기간은 챌린지 기록이 정한다
  assert.deepEqual(plusFromPurchases([{ productId: PLUS_PRODUCTS.challenge, state: 'purchased' }]), { plus: false, plan: null });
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

test('무료 한도: 네이티브엔 잠금 3개·말려 주기 하루 3번(contentDailyMax), 플러스는 무제한(0). 원본은 그대로', () => {
  const s = { locked: ['a', 'b', 'c', 'd'], nudges };
  const free = applyFreeLimits(s, false);
  assert.deepEqual(free.locked, ['a', 'b', 'c']);
  assert.deepEqual(free.nudges, { ...nudges, contentDailyMax: 3 }); // 켜고 끄기는 그대로(무료로 켤 수 있다)
  assert.deepEqual(s.locked, ['a', 'b', 'c', 'd']);
  const plus = applyFreeLimits(s, true);
  assert.deepEqual(plus.locked, ['a', 'b', 'c', 'd']);
  assert.equal(plus.nudges.contentDailyMax, 0);
});

test('하루 3번: 오늘 센 횟수로 판단하고 기기 시간 자정에 0으로', () => {
  const day = new Date(2026, 11, 13, 23, 59).getTime();
  const next = new Date(2026, 11, 14, 0, 0).getTime();
  assert.equal(dayKey(day), 20261213);
  assert.equal(dayKey(next), 20261214);
  assert.equal(nudgeAllowed(2, 20261213, false, day), true); // 3번째까지
  assert.equal(nudgeAllowed(3, 20261213, false, day), false); // 4번째는 안 됨
  assert.equal(nudgeAllowed(3, 20261213, false, next), true); // 자정 넘으면 다시
  assert.equal(nudgeAllowed(99, 20261213, true, day), true); // 플러스는 무제한
});

test('아이폰: 무료 하루 3번을 쇼츠·웹툰에 미리 나눈다', () => {
  assert.deepEqual(iosNudgeCaps(true, true, 3), { shorts: 2, webtoon: 1 });
  assert.deepEqual(iosNudgeCaps(true, false, 3), { shorts: 3, webtoon: 0 });
  assert.deepEqual(iosNudgeCaps(false, true, 3), { shorts: 0, webtoon: 3 });
  assert.deepEqual(iosNudgeCaps(true, true, 0), { shorts: Infinity, webtoon: Infinity });
});

test('출시 기념 평생권: 끝나는 날까지만 할인가·날짜 표시, 지나면 정가', () => {
  const end = new Date(LAUNCH_SALE.endsAt).getTime();
  assert.equal(launchSale(end - 1000).on, true);
  assert.equal(launchSale(end + 1000).on, false);
  assert.match(launchSale(end).until, /^\d{1,2}\/\d{1,2}$/);
  assert.equal(fallbackKrw('lifetime', end - 1000), 19900);
  assert.equal(fallbackKrw('lifetime', end + 1000), 39000);
  assert.equal(fallbackKrw('yearly', end - 1000), 24000); // 구독은 그대로
});

test('연 구독이 가장 이득: 월 3,900 × 12 대비 % 와 한 달 값', () => {
  assert.equal(yearlySavingPct(3900, 24000), 48); // 48.7% → 내림
  assert.equal(yearlySavingPct(null, 24000), null);
  assert.equal(yearlySavingPct(3900, 50000), null);
  assert.equal(perMonth(24000, true), 2000);
  assert.equal(perMonth(19.99, false), 1.66);
});

test('플러스 무료 개방은 개발판 번들만, 출시 번들은 결제로만', () => {
  assert.equal(devPlus('com.olvis.fokko.dev'), true);
  assert.equal(devPlus('com.looinlabs.focusone'), false); // iOS 출시
  assert.equal(devPlus('com.looinlabs.fokko'), false); // Android 출시
  assert.equal(devPlus(undefined), false);
  assert.equal(devPlus(null), false);
});
