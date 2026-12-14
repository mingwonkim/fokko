// 아이폰 스크린 타임 연결 — 아이폰이 아니면 모두 빈 동작. 실제 구현은 screentime.ios.ts
import type { Sched } from '@/domain/iosPlan';

export const iosScreenTime = false;
export const SEL = { locked: 'locked', study: 'study', measure: 'measure', shorts: 'shorts', webtoon: 'webtoon', focusAllow: 'focusAllow' } as const;
export type SelId = (typeof SEL)[keyof typeof SEL];
export type IosLockInput = {
  limitMin: number;
  schedules: Sched[];
  focusUntil: number;
  focusAll: boolean; // 집중 중 대부분 앱 잠금(공부 앱·집중 중 열어 둘 앱 빼고)
  peekUntil: number;
  nudges: { shortsReels: boolean; webtoon: boolean; appHopping: boolean; level: 0 | 1 | 2; webtoonEps: number };
  hopsPerMin: number;
};

export const loadConfig = (): string | null => null;
export const saveConfig = (_json: string) => {};
export const isAuthorized = () => false;
export const requestAuth = async () => false;
export const onAuthChange = (_cb: () => void) => () => {};
export const hasSelection = (_id: SelId) => false;
export const screenMinOn = (_daysAgo: number): number | null => null;
export const prepareShieldIcon = async () => {};
export const syncLocks = (_c: IosLockInput) => {};
export const resyncLocks = (_c: IosLockInput) => {};
export const takePendingNudge = (): { kind: 'appHopping'; app?: string; count?: number } | null => null;
