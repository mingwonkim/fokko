import { requireOptionalNativeModule } from 'expo-modules-core';

/** iOS 전용. 사파리 확장이 마지막으로 페이지에서 돈 시각(초, 없으면 0). 다른 플랫폼은 null. */
export const FokkoSafari = requireOptionalNativeModule<{ getLastSeen(): number }>('FokkoSafari');
