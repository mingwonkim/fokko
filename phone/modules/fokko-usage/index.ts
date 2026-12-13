import { requireOptionalNativeModule } from 'expo-modules-core';

export type AppMinutes = { packageName: string; label: string; minutes: number };
export type TodayUsage = { screenOnMin: number; callMin: number; selfMin: number; apps: AppMinutes[] };
export type LaunchableApp = { packageName: string; label: string; icon: string };

type FokkoUsageNative = {
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
  setConfig(json: string): void;
  getConfig(): string | null;
  isAccessibilityEnabled(): boolean;
  getServiceBeat(): number;
  getEssentialPackages(): string[];
  openAccessibilitySettings(): void;
  getToday(): Promise<TodayUsage>;
  getMinutesToday(packages: string[]): Record<string, number>;
  getDailyScreen(days: number): number[];
  getLaunchableApps(): Promise<LaunchableApp[]>;
  getSelfMinutesIn(ranges: [number, number][]): number;
  getScreenMinutesIn(ranges: [number, number][]): number[];
  hasDndAccess(): boolean;
  openDndAccessSettings(): void;
  setFocusDnd(on: boolean): boolean;
  focusNotice(head: string, title: string, endsAt: number): void;
  focusNoticeEnd(): void;
  headphones(): boolean;
};

/** Android 전용. 웹·iOS·Expo Go 에서는 null → 화면은 가짜 데이터로 떨어진다. */
export const FokkoUsage = requireOptionalNativeModule<FokkoUsageNative>('FokkoUsage');
