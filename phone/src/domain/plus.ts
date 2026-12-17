// Fokko 플러스: 무료/유료 경계를 여기 한 곳에 모은다(주인님 12/13 결정). 경계를 바꿀 땐 이 파일만 고친다.
// 무료: 집중 타이머 · 앱 3개 잠금 · 쇼츠·릴스·웹툰·영상 넘김 말리기 하루 3번 · 하루 한마디 · 기본 토끼
//       (+ 잠금 시간·하루 한계·잠 지키기·빠른 앱 전환 말리기는 횟수 제한 없음)
// 플러스: 말리기 무제한 · Safari 확장 말리기 · 잠글 앱 무제한 · 지난 기록 전체 · 토끼 도감 전부 (주인님 12/13 확정)

/** 스토어 상품 ID (App Store Connect · Play Console 과 같아야 한다) */
export const PLUS_PRODUCTS = {
  monthly: 'com.looinlabs.fokko.plus.monthly',
  yearly: 'com.looinlabs.fokko.plus.yearly',
  lifetime: 'com.looinlabs.fokko.plus.lifetime',
  // 챌린지 참여권(항목 119): iOS 비갱신 구독 1주 · Android 일회성(소모성). 자동 결제 없음. 플러스 기간은 앱이 연다(domain/challenge)
  challenge: 'com.looinlabs.fokko.plus.challenge',
} as const;
export type Plan = keyof typeof PLUS_PRODUCTS;
export const SUB_PLANS = ['yearly', 'monthly'] as const satisfies readonly Plan[];
export const isSub = (p: Plan) => p === 'monthly' || p === 'yearly';

/** 정가(원화). 다른 나라는 스토어가 환산한 값이 들어온다. */
export const LIST_PRICE_KRW: Record<Plan, number> = { monthly: 3900, yearly: 24000, lifetime: 39000, challenge: 4900 };
export const TRIAL_DAYS = 7;
export const FREE_LOCKED_APPS = 3;
/** 무료로 하루에 받는 쇼츠·릴스·웹툰·영상 넘김 말리기 횟수(세 종류 합). 기기 시간 자정(00:00)에 0으로 돌아간다. */
export const FREE_NUDGES_PER_DAY = 3;

// ── 출시 기념 평생권 할인(2주) ── 끝나는 날은 이 상수 하나. 출시일이 정해지면 여기만 바꾼다(JS 라 OTA 로도 바뀜).
// 스토어 가격도 같은 날 되돌려야 한다: ASC 는 가격 일정 예약(scripts/asc-plus-create.mjs), Play 는 손으로.
export const LAUNCH_SALE = { lifetimeKrw: 19900, endsAt: '2026-12-28T23:59:59+09:00' } as const;
export function launchSale(now = Date.now()): { on: boolean; until: string } {
  const end = new Date(LAUNCH_SALE.endsAt);
  const kst = new Date(end.getTime() + 9 * 3_600_000); // 표시는 한국 날짜 기준
  return { on: now <= end.getTime(), until: `${kst.getUTCMonth() + 1}/${kst.getUTCDate()}` };
}
/** 스토어 가격을 못 받을 때 보여 줄 원화 가격(할인 중이면 평생권은 할인가) */
export const fallbackKrw = (p: Plan, now = Date.now()) => (p === 'lifetime' && launchSale(now).on ? LAUNCH_SALE.lifetimeKrw : LIST_PRICE_KRW[p]);

export type PlusFeature = 'contentNudge' | 'safari' | 'unlimitedLocks' | 'history' | 'allRabbits';

/** 권한 판정: 모든 플러스 기능 확인은 이 함수 하나로 한다 */
export function canUse(feature: PlusFeature, plus: boolean): boolean {
  return plus || FREE_FEATURES.has(feature);
}
const FREE_FEATURES = new Set<PlusFeature>([]); // 한때 무료로 풀고 싶으면 여기에 넣는다

/** 하루 횟수가 정해진 말려 주기(빠른 앱 전환은 제한 없음) */
export const PLUS_NUDGES = ['shortsReels', 'webtoon', 'videoSkipping'] as const;
export type PlusNudge = (typeof PLUS_NUDGES)[number];
export const isPlusNudge = (k: string): k is PlusNudge => (PLUS_NUDGES as readonly string[]).includes(k);

export const lockLimit = (plus: boolean) => (canUse('unlimitedLocks', plus) ? Infinity : FREE_LOCKED_APPS);

/** 하루 말려 주기 한도. 0 = 제한 없음(네이티브와 같은 약속) */
export const nudgeDailyMax = (plus: boolean) => (canUse('contentNudge', plus) ? 0 : FREE_NUDGES_PER_DAY);

/** 하루를 가르는 열쇠(기기 시간 기준 날짜). 이 값이 바뀌면 오늘 센 횟수는 0부터 */
export const dayKey = (now = Date.now()) => { const d = new Date(now); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

/** 오늘 이미 띄운 횟수(countDay 날의 count)로 한 번 더 띄워도 되는지 */
export function nudgeAllowed(count: number, countDay: number, plus: boolean, now = Date.now()): boolean {
  const max = nudgeDailyMax(plus);
  return max === 0 || (countDay === dayKey(now) ? count : 0) < max;
}

/** 네이티브(잠금·말려 주기)에 넘길 때 무료 한도를 적용. 화면용 원본 설정은 그대로 둬서 플러스가 되면 바로 돌아온다. */
export function applyFreeLimits<T extends { locked: string[]; nudges: object }>(s: T, plus: boolean): T & { nudges: { contentDailyMax: number } } {
  return { ...s, locked: s.locked.slice(0, lockLimit(plus)), nudges: { ...s.nudges, contentDailyMax: nudgeDailyMax(plus) } };
}

/** 아이폰: 쇼츠·웹툰 앱을 쓴 시간 문턱이 따로 걸려 순서를 알 수 없다 → 무료면 하루 3번을 미리 나눈다(둘 다 켜면 쇼츠 2·웹툰 1) */
export function iosNudgeCaps(shortsOn: boolean, webtoonOn: boolean, max: number): { shorts: number; webtoon: number } {
  if (max === 0) return { shorts: Infinity, webtoon: Infinity };
  if (shortsOn && webtoonOn) return { shorts: Math.ceil(max / 2), webtoon: Math.floor(max / 2) };
  return { shorts: shortsOn ? max : 0, webtoon: webtoonOn ? max : 0 };
}

export type OwnedPurchase = { productId: string; state: 'pending' | 'purchased' | 'unknown' };
export type PlusStatus = { plus: boolean; plan: Plan | null };

/** 개발판(APP_VARIANT=dev 번들 com.olvis.fokko.dev)만 결제 없이 플러스를 연다(주인님 폰 시험용, 12/13). 출시 번들은 늘 false */
export const DEV_APP_ID = 'com.olvis.fokko.dev';
export const devPlus = (appId: string | null | undefined) => appId === DEV_APP_ID;

/** 가진 구매에서 플러스 여부. 결제 대기(pending)는 아직 아님. 여러 개면 평생 > 연 > 월. 챌린지 참여권은 여기서 보지 않는다(기간은 challengePlus) */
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
