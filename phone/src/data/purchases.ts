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
export async function checkPlus(): Promise<PlusStatus | null> {
  const appId = Platform.OS === 'ios' ? Constants.expoConfig?.ios?.bundleIdentifier : Constants.expoConfig?.android?.package;
  if (devPlus(appId)) return { plus: true, plan: 'lifetime' };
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
