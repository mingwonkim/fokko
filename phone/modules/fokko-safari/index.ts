import { requireOptionalNativeModule } from 'expo-modules-core';

/**
 * iOS 전용. 다른 플랫폼은 null.
 * getLastSeen: 사파리 확장이 마지막으로 페이지에서 돈 시각(초, 없으면 0).
 * setPlus: Fokko 플러스 여부를 공유 키체인에 남긴다(확장이 플러스일 때만 카드를 띄운다).
 */
export const FokkoSafari = requireOptionalNativeModule<{ getLastSeen(): number; setPlus(on: boolean): void }>('FokkoSafari');
