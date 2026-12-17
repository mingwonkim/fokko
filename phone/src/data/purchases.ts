// 앱 안 결제(expo-iap: iOS StoreKit 2 / Android Play Billing). 서버 없이 기기에서 구매·복원·권한을 확인한다(BrainFresh 방식).
// 결과는 이벤트로 오므로 buy() 가 리스너를 잠깐 걸고 결과 하나를 기다린다. 무료/유료 경계는 domain/plus.
import { Platform } from 'react-native';
import * as IAP from 'expo-iap';
import Constants from 'expo-constants';
import { devPlus, pickOffer, PLUS_PRODUCTS, plusFromPurchases, type Plan, type PlusStatus } from '@/domain/plus';

export type PlanPrice = { label: string; amount: number | null; trial: boolean };
export type Prices = { plans: Partial<Record<Plan, PlanPrice>>; krw: boolean };
export type BuyResult = 'ok' | 'cancelled' | 'pending' | { error: string };

let ready: Promise<boolean> | null = null;
function connect(): Promise<boolean> {
  ready ??= IAP.initConnection()
    .then(() => true)
    .catch(() => {
      ready = null;
      return false;
    });
  return ready;
}

const offerToken: Partial<Record<Plan, string | null>> = {}; // Android 구독은 offerToken 이 있어야 산다(무료 체험 우선)

/** 스토어에 등록된 현지 가격·체험 가능 여부. 못 불러오면 비어 있음(화면은 정가로 대신) */
export async function loadPrices(): Promise<Prices> {
  const out: Prices = { plans: {}, krw: true };
  if (!(await connect())) return out;
  try {
    const [inapp, subs] = await Promise.all([
      IAP.fetchProducts({ skus: [PLUS_PRODUCTS.lifetime], type: 'in-app' }),
      IAP.fetchProducts({ skus: [PLUS_PRODUCTS.monthly, PLUS_PRODUCTS.yearly], type: 'subs' }),
    ]);
    const ch = await IAP.fetchProducts({ skus: [PLUS_PRODUCTS.challenge], type: 'all' }).catch(() => null); // 참여권(iOS 비갱신 구독·Android 일회성). 아직 없으면 빈칸
    const chp = (ch ?? []).find((p) => p.id === PLUS_PRODUCTS.challenge);
    if (chp) out.plans.challenge = { label: chp.displayPrice, amount: chp.price ?? null, trial: false };
    const life = (inapp ?? []).find((p) => p.id === PLUS_PRODUCTS.lifetime);
    if (life) out.plans.lifetime = { label: life.displayPrice, amount: life.price ?? null, trial: false };
    for (const plan of ['monthly', 'yearly'] as const) {
      const p = (subs ?? []).find((x) => x.id === PLUS_PRODUCTS[plan]) as IAP.ProductSubscription | undefined;
      if (!p) continue;
      const offer = pickOffer(p.subscriptionOffers ?? []);
      offerToken[plan] = offer.token;
      // iOS 는 체험 혜택이 늘 실려 오므로 그룹 기준 자격을 따로 묻는다. Android 는 자격 없으면 혜택이 안 내려온다.
      const groupId = 'subscriptionGroupIdIOS' in p ? p.subscriptionGroupIdIOS : null;
      const iosTrial = (p.subscriptionOffers ?? []).some((o) => o.paymentMode === 'free-trial');
      const trial = Platform.OS === 'ios' ? iosTrial && !!groupId && (await IAP.isEligibleForIntroOfferIOS(groupId).catch(() => false)) : offer.trial;
      out.plans[plan] = { label: p.displayPrice, amount: p.price ?? null, trial };
      out.krw = p.currency === 'KRW';
    }
  } catch {
    // 상품 미등록·네트워크 — 가격 없이 진행
  }
  return out;
}

const appId = () => (Platform.OS === 'ios' ? Constants.expoConfig?.ios?.bundleIdentifier : Constants.expoConfig?.android?.package);
/** 개발판(주인님 폰): 결제 없이 플러스. '무료인 척'을 켜면(챌린지 시험 스위치) 스토어 확인 없이 무료 */
export const isDevBuild = () => devPlus(appId());

/** 참여권 결제 ID: 서버에서 연속 기록을 찾는 열쇠(iOS 거래 ID · Android purchaseToken) */
const challengeKey = (p: IAP.Purchase) => (Platform.OS === 'android' ? p.purchaseToken : (p.transactionId ?? p.id)) ?? null;

export type ChallengeBuy = { id: string } | 'cancelled' | 'pending' | { error: string };

/** 챌린지 참여권 결제. 끝내기는 확인만(소모하지 않음 — Android 는 연속이 끝날 때 consumeChallenge). 개발판은 가짜 결제 */
export async function buyChallenge(): Promise<ChallengeBuy> {
  if (isDevBuild()) return { id: `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}` };
  if (!(await connect())) return { error: '스토어에 연결하지 못했어요' };
  const sku = PLUS_PRODUCTS.challenge;
  return new Promise<ChallengeBuy>((resolve) => {
    const done = (r: ChallengeBuy) => { ok.remove(); err.remove(); resolve(r); };
    const ok = IAP.purchaseUpdatedListener(async (p) => {
      if (p.productId !== sku) return;
      if (p.purchaseState === 'pending') return done('pending');
      await IAP.finishTransaction({ purchase: p, isConsumable: false }).catch(() => {});
      const id = challengeKey(p);
      done(id ? { id } : { error: '결제 기록을 찾지 못했어요' });
    });
    const err = IAP.purchaseErrorListener((e) => done(e.code === IAP.ErrorCode.UserCancelled ? 'cancelled' : { error: e.message || '결제하지 못했어요' }));
    IAP.requestPurchase({ type: 'in-app', request: { apple: { sku }, google: { skus: [sku] } } }).catch((e: unknown) => done({ error: e instanceof Error ? e.message : '결제하지 못했어요' }));
  });
}

/** 가진 참여권 결제 ID(다시 설치·기기 변경 때 연속 기록을 찾는다). 없거나 확인 못 하면 null */
export async function ownedChallenge(): Promise<string | null> {
  if (isDevBuild() || !(await connect())) return null;
  try {
    const owned = await IAP.getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
    const p = owned.filter((x) => x.productId === PLUS_PRODUCTS.challenge && x.purchaseState === 'purchased').sort((a, b) => b.transactionDate - a.transactionDate)[0];
    return p ? challengeKey(p) : null;
  } catch {
    return null;
  }
}

/** Android: 연속이 끝나면 소모해서 다시 살 수 있게(iOS 비갱신 구독은 기간이 지나면 끝). 성공하면 true */
export async function consumeChallenge(id: string): Promise<boolean> {
  if (Platform.OS !== 'android' || id.startsWith('dev-')) return true;
  if (!(await connect())) return false;
  return IAP.consumePurchaseAndroid(id).then(() => true, () => false);
}

export async function buy(plan: Plan): Promise<BuyResult> {
  if (!(await connect())) return { error: '스토어에 연결하지 못했어요' };
  const sku = PLUS_PRODUCTS[plan];
  if (plan !== 'lifetime' && offerToken[plan] === undefined) await loadPrices();
  return new Promise<BuyResult>((resolve) => {
    const done = (r: BuyResult) => {
      ok.remove();
      err.remove();
      resolve(r);
    };
    const ok = IAP.purchaseUpdatedListener(async (p) => {
      if (p.productId !== sku) return;
      if (p.purchaseState === 'pending') return done('pending');
      await IAP.finishTransaction({ purchase: p, isConsumable: false }).catch(() => {});
      done('ok');
    });
    const err = IAP.purchaseErrorListener((e) => done(e.code === IAP.ErrorCode.UserCancelled ? 'cancelled' : { error: e.message || '결제하지 못했어요' }));
    const token = offerToken[plan];
    const req =
      plan === 'lifetime'
        ? IAP.requestPurchase({ type: 'in-app', request: { apple: { sku }, google: { skus: [sku] } } })
        : IAP.requestPurchase({ type: 'subs', request: { apple: { sku }, google: { skus: [sku], subscriptionOffers: token ? [{ sku, offerToken: token }] : [] } } });
    req.catch((e: unknown) => done({ error: e instanceof Error ? e.message : '결제하지 못했어요' }));
  });
}

/** 지금 가진 권한. 확인 못 하면 null(마지막 값 유지). 확인하면서 끝내지 않은 거래를 마무리한다(Android 3일 안 미확인 시 환불) */
export async function checkPlus(devNoPlus = false): Promise<PlusStatus | null> {
  if (isDevBuild()) return devNoPlus ? { plus: false, plan: null } : { plus: true, plan: 'lifetime' };
  if (!(await connect())) return null;
  try {
    const owned = await IAP.getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
    for (const p of owned) if (p.purchaseState === 'purchased') await IAP.finishTransaction({ purchase: p, isConsumable: false }).catch(() => {});
    return plusFromPurchases(owned.map((p) => ({ productId: p.productId, state: p.purchaseState })));
  } catch {
    return null;
  }
}

export async function restore(): Promise<PlusStatus | null> {
  if (!(await connect())) return null;
  try {
    await IAP.restorePurchases();
  } catch {
    // 복원 실패해도 아래에서 가진 것만 다시 본다
  }
  return checkPlus();
}

/** 구독 관리(해지) 화면 */
export const manageSubscription = () => IAP.deepLinkToSubscriptions({}).catch(() => {});
