// 플러스 잠금 지점에서 쓰는 손잡이. 판정 자체는 domain/plus 의 canUse 하나.
import { router } from 'expo-router';
import { canUse, type PlusFeature } from '@/domain/plus';
import { getSettings, setPlus } from '@/data/settings';
import { checkPlus } from '@/data/purchases';

export const openPaywall = (from?: PlusFeature) => router.push({ pathname: '/plus', params: from ? { from } : {} });

/** 플러스 기능이면 열고, 아니면 결제 화면 */
export function withPlus(feature: PlusFeature, go: () => void) {
  if (canUse(feature, getSettings().plus)) go();
  else openPaywall(feature);
}

/** 스토어에서 권한을 다시 확인(앱 시작·앞으로 올 때). 확인 못 하면 마지막 값을 둔다 */
export const refreshPlus = () => { void checkPlus(getSettings().devNoPlus).then(setPlus); };
