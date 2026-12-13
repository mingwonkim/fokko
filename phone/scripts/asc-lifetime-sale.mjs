#!/usr/bin/env node
/**
 * 평생권(ASC 6846637366) 가격 일정: 지금부터 출시 기념가, 끝난 다음 날부터 정가. 한국 원화 기준(다른 나라는 애플 환산).
 *   node scripts/asc-lifetime-sale.mjs <할인가> <정가> <정가 시작일 YYYY-MM-DD>
 * 예) node scripts/asc-lifetime-sale.mjs 19900 39000 2026-12-29   — 출시일이 바뀌면 날짜만 바꿔 다시 돌린다(일정은 통째로 바뀜).
 */
import { api } from './asc-api.mjs';
const IAP = '6846637366';
const [sale, list, from] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
async function point(krw) {
  for (let next = `/v2/inAppPurchases/${IAP}/pricePoints?filter[territory]=KOR&limit=200`; next; ) {
    const r = await api('GET', next);
    const p = r.data.find((x) => Number(x.attributes.customerPrice) === krw);
    if (p) return p.id;
    next = r.links?.next;
  }
  throw new Error(`₩${krw} 가격대 없음`);
}
const [ps, pl] = [await point(sale), await point(list)];
await api('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules',
  relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: IAP } }, baseTerritory: { data: { type: 'territories', id: 'KOR' } },
    manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${s}' }, { type: 'inAppPurchasePrices', id: '${l}' }] } } },
  included: [
    { type: 'inAppPurchasePrices', id: '${s}', attributes: { startDate: null, endDate: from }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: ps } } } },
    { type: 'inAppPurchasePrices', id: '${l}', attributes: { startDate: from, endDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pl } } } },
  ] });
const sch = await api('GET', `/v2/inAppPurchases/${IAP}/iapPriceSchedule`);
const prices = await api('GET', `/v1/inAppPurchasePriceSchedules/${sch.data.id}/manualPrices?include=inAppPurchasePricePoint&filter[territory]=KOR`);
for (const p of prices.data) {
  const pp = prices.included.find((x) => x.id === p.relationships.inAppPurchasePricePoint.data.id);
  console.log(`₩${pp.attributes.customerPrice}  ${p.attributes.startDate ?? '지금'} → ${p.attributes.endDate ?? '계속'}`);
}
