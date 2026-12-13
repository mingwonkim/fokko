// Fokko 플러스: 무료/유료 경계를 여기 한 곳에 모은다(주인님 12/13 결정). 경계를 바꿀 땐 이 파일만 고친다.
// 무료: 집중 타이머 · 앱 2개 잠금 · 하루 한마디 · 기본 토끼 (+ 잠금 시간·하루 한계·잠 지키기·빠른 앱 전환 말리기)
// 플러스: 쇼츠·릴스·웹툰·영상 넘김 말리기 · Safari 확장 말리기 · 잠글 앱 무제한 · 지난 기록 전체 · 토끼 도감 전부

/** 스토어 상품 ID (App Store Connect · Play Console 과 같아야 한다) */
export const PLUS_PRODUCTS = {
  monthly: 'com.looinlabs.fokko.plus.monthly',
  yearly: 'com.looinlabs.fokko.plus.yearly',
  lifetime: 'com.looinlabs.fokko.plus.lifetime',
} as const;
export type Plan = keyof typeof PLUS_PRODUCTS;
export const SUB_PLANS = ['yearly', 'monthly'] as const satisfies readonly Plan[];
export const isSub = (p: Plan) => p !== 'lifetime';

/** 스토어 가격을 못 받을 때 보여 주는 정가(원화). 다른 나라는 스토어가 환산한 값이 들어온다. */
export const LIST_PRICE_KRW: Record<Plan, number> = { monthly: 3900, yearly: 24000, lifetime: 39000 };
export const TRIAL_DAYS = 7;
export const FREE_LOCKED_APPS = 2;

export type PlusFeature = 'contentNudge' | 'safari' | 'unlimitedLocks' | 'history' | 'allRabbits';

/** 권한 판정: 모든 플러스 기능 확인은 이 함수 하나로 한다 */
export function canUse(feature: PlusFeature, plus: boolean): boolean {
  return plus || FREE_FEATURES.has(feature);
}
const FREE_FEATURES = new Set<PlusFeature>([]); // 한때 무료로 풀고 싶으면 여기에 넣는다

/** 말려 주기 중 플러스인 것(빠른 앱 전환은 무료) */
export const PLUS_NUDGES = ['shortsReels', 'webtoon', 'videoSkipping'] as const;
export type PlusNudge = (typeof PLUS_NUDGES)[number];
export const isPlusNudge = (k: string): k is PlusNudge => (PLUS_NUDGES as readonly string[]).includes(k);

export const lockLimit = (plus: boolean) => (canUse('unlimitedLocks', plus) ? Infinity : FREE_LOCKED_APPS);

/** 네이티브(잠금·말려 주기)에 넘길 때 무료 한도를 적용. 화면용 원본 설정은 그대로 둬서 플러스가 되면 바로 돌아온다. */
export function applyFreeLimits<T extends { locked: string[]; nudges: Record<PlusNudge, boolean> }>(s: T, plus: boolean): T {
  if (plus) return s;
  const nudges = { ...s.nudges };
  for (const k of PLUS_NUDGES) if (!canUse('contentNudge', plus)) nudges[k] = false;
  return { ...s, locked: s.locked.slice(0, lockLimit(plus)), nudges };
}

export type OwnedPurchase = { productId: string; state: 'pending' | 'purchased' | 'unknown' };
export type PlusStatus = { plus: boolean; plan: Plan | null };

/** 가진 구매에서 플러스 여부. 결제 대기(pending)는 아직 아님. 여러 개면 평생 > 연 > 월 */
export function plusFromPurchases(owned: OwnedPurchase[]): PlusStatus {
  const has = (p: Plan) => owned.some((o) => o.state === 'purchased' && o.productId === PLUS_PRODUCTS[p]);
  const plan = (['lifetime', 'yearly', 'monthly'] as const).find(has) ?? null;
  return { plus: plan !== null, plan };
}

export const planOf = (productId: string): Plan | null => (Object.keys(PLUS_PRODUCTS) as Plan[]).find((p) => PLUS_PRODUCTS[p] === productId) ?? null;

/** 연 구독이 월 구독 12번보다 몇 % 싼지(내림 — 부풀리지 않게). 가격을 모르면 null */
export function yearlySavingPct(monthly: number | null, yearly: number | null): number | null {
  if (!monthly || !yearly) return null;
  const pct = Math.floor((1 - yearly / (monthly * 12)) * 100);
  return pct > 0 ? pct : null;
}

/** 연 구독의 한 달 값(원화는 10원 단위 내림) */
export const perMonth = (yearly: number, krw: boolean) => (krw ? Math.floor(yearly / 12 / 10) * 10 : Math.floor((yearly / 12) * 100) / 100);

type Offer = { paymentMode?: string | null; offerTokenAndroid?: string | null; basePlanIdAndroid?: string | null };
/** Android 구독을 살 때 넘길 혜택: 무료 체험이 있으면(체험 자격은 Play 가 판단해 자격 없으면 안 내려옴) 그것, 없으면 기본 요금제 */
export function pickOffer(offers: Offer[]): { token: string | null; trial: boolean } {
  const withToken = offers.filter((o) => o.offerTokenAndroid);
  const trial = withToken.find((o) => o.paymentMode === 'free-trial');
  const chosen = trial ?? withToken[0];
  return { token: chosen?.offerTokenAndroid ?? null, trial: !!trial };
}
