import { requireOptionalNativeModule } from 'expo';

/** iOS 전용: 잠금 화면·다이나믹 아일랜드 남은 시간(Live Activity). 시각은 ms. 다른 플랫폼은 null.
 * (index.ts 의 보고서 화면과 떼어 둔다 — 그쪽은 iOS 에서만 불러야 해서) */
export const FokkoIosLive = requireOptionalNativeModule<{
  liveStart(phase: string, title: string, startedAt: number, endsAt: number): void;
  liveEnd(): void;
  liveEnabled(): boolean;
  headphones(): boolean;
  audioLogStart?(): void;
  audioInterrupted?(): boolean;
  addListener?(event: 'audioInterruptionEnded', cb: () => void): { remove(): void };
}>('FokkoIos');
