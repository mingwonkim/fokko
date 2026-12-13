#!/usr/bin/env node
/**
 * App Store Connect 에 Fokko 플러스 상품 만들기(심사 제출은 안 한다. 앱 2.0.0 제출 때 같이 낸다).
 *   node scripts/asc-plus-create.mjs <심사용 결제 화면 캡처.png|jpg>
 * 구독 그룹 'Fokko 플러스' + 월·연 자동 갱신 구독(7일 무료 체험) + 평생 이용권(비소모성). 한국 원화 기준, 다른 나라는 애플 환산.
 * 다시 돌려도 된다: 이미 있는 것은 건너뛰고 빠진 단계만 채운다. 결과 ID 를 마지막에 찍는다.
 */
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { api, all } from './asc-api.mjs';

const APP = '6821653231';
const SHOT = process.argv[2];
const SUBS = [
  { productId: 'com.looinlabs.fokko.plus.yearly', name: 'Fokko 플러스 연간', period: 'ONE_YEAR', level: 1, krw: 24000,
    loc: { ko: ['Fokko 플러스 연간', '쇼츠·웹툰 말리기, 잠금 무제한, 기록·도감 전부'], 'en-US': ['Fokko Plus Yearly', 'Nudges, unlimited app locks, full history'] } },
  { productId: 'com.looinlabs.fokko.plus.monthly', name: 'Fokko 플러스 월간', period: 'ONE_MONTH', level: 2, krw: 3900,
    loc: { ko: ['Fokko 플러스 월간', '쇼츠·웹툰 말리기, 잠금 무제한, 기록·도감 전부'], 'en-US': ['Fokko Plus Monthly', 'Nudges, unlimited app locks, full history'] } },
];
const LIFE = { productId: 'com.looinlabs.fokko.plus.lifetime', name: 'Fokko 플러스 평생', krw: 39000,
  loc: { ko: ['Fokko 플러스 평생', '한 번 결제로 Fokko 플러스를 계속 써요'], 'en-US': ['Fokko Plus Lifetime', 'Pay once, keep Fokko Plus forever'] } };
const NOTE = '무료 앱의 유료 기능 Fokko 플러스입니다. 앱의 기록 탭 > 지난 기록 전체, 도감 탭의 잠긴 토끼, 또는 잠금 탭에서 3번째 잠글 앱을 고르면 결제 화면이 뜹니다. 월·연 구독은 7일 무료 체험이 있습니다.';

const territories = (await all('/v1/territories?limit=200')).map((t) => t.id).filter((id) => id !== 'CHN'); // 중국 본토는 ICP 없음(다른 앱과 같게)
const terrRefs = territories.map((id) => ({ type: 'territories', id }));

async function pricePoint(path, krw) {
  for (let next = `${path}?filter[territory]=KOR&limit=200`; next; ) {
    const r = await api('GET', next);
    const p = r.data.find((x) => Number(x.attributes.customerPrice) === krw);
    if (p) return p;
    next = r.links?.next;
  }
  throw new Error(`₩${krw} 가격대 없음 (${path})`);
}

async function uploadShot(kind, rel, id) {
  const buf = readFileSync(SHOT);
  const res = (await api('POST', `/v1/${kind}`, { data: { type: kind, attributes: { fileName: SHOT.split('/').pop(), fileSize: statSync(SHOT).size }, relationships: { [rel]: { data: { type: rel === 'subscription' ? 'subscriptions' : 'inAppPurchases', id } } } } })).data;
  for (const op of res.attributes.uploadOperations) {
    const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error(`스크린샷 올리기 ${r.status}`);
  }
  await api('PATCH', `/v1/${kind}/${res.id}`, { data: { type: kind, id: res.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(buf).digest('hex') } } });
}

// ── 구독 그룹 ──
let group = (await api('GET', `/v1/apps/${APP}/subscriptionGroups`)).data.find((g) => g.attributes.referenceName === 'Fokko 플러스');
if (!group) {
  group = (await api('POST', '/v1/subscriptionGroups', { data: { type: 'subscriptionGroups', attributes: { referenceName: 'Fokko 플러스' }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
  for (const [locale, name] of [['ko', 'Fokko 플러스'], ['en-US', 'Fokko Plus']])
    await api('POST', '/v1/subscriptionGroupLocalizations', { data: { type: 'subscriptionGroupLocalizations', attributes: { locale, name }, relationships: { subscriptionGroup: { data: { type: 'subscriptionGroups', id: group.id } } } } });
  console.log('그룹 만듦', group.id);
}

const existingSubs = (await api('GET', `/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`)).data;
const out = { group: group.id };
for (const s of SUBS) {
  let sub = existingSubs.find((x) => x.attributes.productId === s.productId);
  if (!sub) {
    sub = (await api('POST', '/v1/subscriptions', { data: { type: 'subscriptions', attributes: { name: s.name, productId: s.productId, subscriptionPeriod: s.period, groupLevel: s.level, reviewNote: NOTE, familySharable: false }, relationships: { group: { data: { type: 'subscriptionGroups', id: group.id } } } } })).data;
    for (const [locale, [name, description]] of Object.entries(s.loc))
      await api('POST', '/v1/subscriptionLocalizations', { data: { type: 'subscriptionLocalizations', attributes: { locale, name, description }, relationships: { subscription: { data: { type: 'subscriptions', id: sub.id } } } } });
    console.log('구독 만듦', s.productId, sub.id);
  }
  out[s.productId] = sub.id;
  const ref = { subscription: { data: { type: 'subscriptions', id: sub.id } } };
  // 판매 국가
  const av = await api('GET', `/v1/subscriptions/${sub.id}/subscriptionAvailability`).catch(() => null);
  if (!av?.data) await api('POST', '/v1/subscriptionAvailabilities', { data: { type: 'subscriptionAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { ...ref, availableTerritories: { data: terrRefs } } } });
  // 가격: 한국 가격대 → 애플 환산(equalizations)으로 나라마다
  const have = new Set((await all(`/v1/subscriptions/${sub.id}/prices?include=territory&limit=200`)).map((p) => p.relationships?.territory?.data?.id));
  if (!have.has('KOR')) {
    const kor = await pricePoint(`/v1/subscriptions/${sub.id}/pricePoints`, s.krw);
    const eq = await all(`/v1/subscriptionPricePoints/${kor.id}/equalizations?include=territory&limit=200`);
    const points = [kor, ...eq].filter((p) => { const t = p.relationships?.territory?.data?.id ?? 'KOR'; return territories.includes(t); });
    for (const p of points)
      await api('POST', '/v1/subscriptionPrices', { data: { type: 'subscriptionPrices', attributes: { startDate: null, preserveCurrentPrice: false }, relationships: { ...ref, subscriptionPricePoint: { data: { type: 'subscriptionPricePoints', id: p.id } } } } });
    console.log(`  가격 ${points.length}개 나라 (한국 ₩${s.krw})`);
  }
  // 7일 무료 체험(처음 구독하는 사람)
  const intro = (await api('GET', `/v1/subscriptions/${sub.id}/introductoryOffers?limit=200`)).data;
  if (!intro.length) {
    let n = 0;
    for (const t of territories) {
      await api('POST', '/v1/subscriptionIntroductoryOffers', { data: { type: 'subscriptionIntroductoryOffers', attributes: { duration: 'ONE_WEEK', offerMode: 'FREE_TRIAL', numberOfPeriods: 1 }, relationships: { ...ref, territory: { data: { type: 'territories', id: t } } } } });
      n++;
    }
    console.log(`  7일 무료 체험 ${n}개 나라`);
  }
  const shot = await api('GET', `/v1/subscriptions/${sub.id}/appStoreReviewScreenshot`).catch(() => null);
  if (!shot?.data && SHOT) await uploadShot('subscriptionAppStoreReviewScreenshots', 'subscription', sub.id);
}

// ── 평생 이용권(비소모성) ──
let life = (await api('GET', `/v1/apps/${APP}/inAppPurchasesV2?limit=200`)).data.find((x) => x.attributes.productId === LIFE.productId);
if (!life) {
  life = (await api('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes: { name: LIFE.name, productId: LIFE.productId, inAppPurchaseType: 'NON_CONSUMABLE', reviewNote: NOTE, familySharable: false }, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
  const ref = { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: life.id } } };
  for (const [locale, [name, description]] of Object.entries(LIFE.loc))
    await api('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: ref } });
  const point = await pricePoint(`/v2/inAppPurchases/${life.id}/pricePoints`, LIFE.krw);
  await api('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules',
    relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: life.id } }, baseTerritory: { data: { type: 'territories', id: 'KOR' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } },
    included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: point.id } } } }] });
  await api('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: life.id } }, availableTerritories: { data: terrRefs } } } });
  if (SHOT) await uploadShot('inAppPurchaseAppStoreReviewScreenshots', 'inAppPurchaseV2', life.id);
  console.log('평생권 만듦', life.id);
}
out[LIFE.productId] = life.id;
console.log(JSON.stringify(out, null, 2));
