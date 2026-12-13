#!/usr/bin/env node
/**
 * Google Play 에 Fokko 플러스 상품 만들기·켜기(com.looinlabs.fokko). 다시 돌려도 된다(있으면 건너뜀).
 *   node scripts/play-plus-create.mjs
 * 구독 2개(각각 기본 요금제 monthly / yearly, 혜택 free-trial-7d = 처음 구독자 7일 무료) + 일회성 상품 lifetime.
 * 가격은 한국 원화, 다른 나라는 Play 환산(convertRegionPrices). 서비스 계정은 여우비 것(~/.config/harujon/play-service-account.json).
 */
import { createRequire } from 'node:module';
const require = createRequire(`${process.env.HOME}/CodingProjects/harujon-rn/functions/package.json`);
const { GoogleAuth } = require('google-auth-library');

const PKG = 'com.looinlabs.fokko';
const auth = new GoogleAuth({ keyFile: `${process.env.HOME}/.config/harujon/play-service-account.json`, scopes: ['https://www.googleapis.com/auth/androidpublisher'] });
async function play(method, path, body) {
  const client = await auth.getClient();
  const r = await client.request({ url: `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}${path}`, method, data: body, validateStatus: () => true });
  if (r.status >= 300) throw new Error(`${method} ${path} ${r.status} ${JSON.stringify(r.data).slice(0, 1200)}`);
  return r.data;
}

const BENEFITS = ['쇼츠·릴스·웹툰 말려 주기', '잠글 앱 무제한', '지난 기록·토끼 도감 전부'];
const SUBS = [
  { productId: 'com.looinlabs.fokko.plus.monthly', basePlanId: 'monthly', period: 'P1M', krw: 3900, title: 'Fokko 플러스 월간', en: 'Fokko Plus Monthly' },
  { productId: 'com.looinlabs.fokko.plus.yearly', basePlanId: 'yearly', period: 'P1Y', krw: 24000, title: 'Fokko 플러스 연간', en: 'Fokko Plus Yearly' },
];
const LIFE = { productId: 'com.looinlabs.fokko.plus.lifetime', krw: 39000, title: 'Fokko 플러스 평생', en: 'Fokko Plus Lifetime' };
const OFFER = 'free-trial-7d';

async function convert(krw) {
  const c = await play('POST', '/pricing:convertRegionPrices', { price: { currencyCode: 'KRW', units: String(krw) } });
  const regions = Object.entries(c.convertedRegionPrices).map(([regionCode, v]) => ({ regionCode, price: regionCode === 'KR' ? { currencyCode: 'KRW', units: String(krw) } : v.price }));
  return { regions, version: c.regionVersion.version };
}

const haveSubs = new Set(((await play('GET', '/subscriptions')).subscriptions ?? []).map((s) => s.productId));
for (const s of SUBS) {
  const { regions, version } = await convert(s.krw);
  const rv = `regionsVersion.version=${encodeURIComponent(version)}`;
  if (!haveSubs.has(s.productId)) {
    await play('POST', `/subscriptions?productId=${s.productId}&${rv}`, {
      packageName: PKG, productId: s.productId,
      listings: [
        { languageCode: 'ko-KR', title: s.title, benefits: BENEFITS, description: '무료 앱의 유료 기능 Fokko 플러스' },
        { languageCode: 'en-US', title: s.en, benefits: ['Shorts & webtoon nudges', 'Unlimited app locks', 'Full history & rabbit collection'], description: 'Fokko Plus paid features' },
      ],
      basePlans: [{
        basePlanId: s.basePlanId,
        autoRenewingBasePlanType: { billingPeriodDuration: s.period, gracePeriodDuration: 'P3D', resubscribeState: 'RESUBSCRIBE_STATE_ACTIVE', prorationMode: 'SUBSCRIPTION_PRORATION_MODE_CHARGE_ON_NEXT_BILLING_DATE', legacyCompatible: true },
        regionalConfigs: regions.map((r) => ({ regionCode: r.regionCode, newSubscriberAvailability: true, price: r.price })),
      }],
    });
    console.log('구독 만듦', s.productId);
  }
  const sub = await play('GET', `/subscriptions/${s.productId}`);
  if (sub.basePlans.find((b) => b.basePlanId === s.basePlanId)?.state !== 'ACTIVE') {
    await play('POST', `/subscriptions/${s.productId}/basePlans/${s.basePlanId}:activate`, { packageName: PKG, productId: s.productId, basePlanId: s.basePlanId });
    console.log('  기본 요금제 켬', s.basePlanId);
  }
  const offers = (await play('GET', `/subscriptions/${s.productId}/basePlans/${s.basePlanId}/offers`)).subscriptionOffers ?? [];
  let offer = offers.find((o) => o.offerId === OFFER);
  if (!offer) {
    offer = await play('POST', `/subscriptions/${s.productId}/basePlans/${s.basePlanId}/offers?offerId=${OFFER}&${rv}`, {
      packageName: PKG, productId: s.productId, basePlanId: s.basePlanId, offerId: OFFER,
      phases: [{ recurrenceCount: 1, duration: 'P7D', regionalConfigs: regions.map((r) => ({ regionCode: r.regionCode, free: {} })) }],
      targeting: { acquisitionRule: { scope: { anySubscriptionInApp: {} } } }, // 이 앱에서 구독한 적 없는 사람만
      regionalConfigs: regions.map((r) => ({ regionCode: r.regionCode, newSubscriberAvailability: true })),
    });
    console.log('  혜택 만듦', OFFER);
  }
  if (offer.state !== 'ACTIVE') {
    await play('POST', `/subscriptions/${s.productId}/basePlans/${s.basePlanId}/offers/${OFFER}:activate`, { packageName: PKG, productId: s.productId, basePlanId: s.basePlanId, offerId: OFFER });
    console.log('  혜택 켬', OFFER);
  }
}

const haveLife = ((await play('GET', '/oneTimeProducts')).oneTimeProducts ?? []).some((p) => p.productId === LIFE.productId);
if (!haveLife) {
  const { regions, version } = await convert(LIFE.krw);
  await play('PATCH', `/onetimeproducts/${LIFE.productId}?allowMissing=true&updateMask=listings,purchaseOptions&regionsVersion.version=${encodeURIComponent(version)}`, {
    packageName: PKG, productId: LIFE.productId,
    listings: [{ languageCode: 'ko-KR', title: LIFE.title, description: '한 번 결제로 Fokko 플러스를 계속 써요' }, { languageCode: 'en-US', title: LIFE.en, description: 'Pay once, keep Fokko Plus forever' }],
    purchaseOptions: [{ purchaseOptionId: 'buy', buyOption: { legacyCompatible: true }, regionalPricingAndAvailabilityConfigs: regions.map((r) => ({ regionCode: r.regionCode, availability: 'AVAILABLE', price: r.price })) }],
  });
  await play('POST', `/oneTimeProducts/${LIFE.productId}/purchaseOptions:batchUpdateStates`, { requests: [{ activatePurchaseOptionRequest: { packageName: PKG, productId: LIFE.productId, purchaseOptionId: 'buy' } }] });
  console.log('평생권 만듦·켬', LIFE.productId);
}
console.log('끝');
