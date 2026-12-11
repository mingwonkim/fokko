// 잠 지키기: 최근 밤마다 취침 뒤 폰 사용 분. Android 는 사용 정보로 재고, 웹 시안은 가짜, iOS 는 아직 못 잰다(null).
import { Platform } from 'react-native';
import { FokkoUsage } from '../../modules/fokko-usage';
import { nightRanges } from '@/domain/habits';
import type { Sleep } from '@/data/settings';

export type NightUse = { label: string; min: number };

const FAKE = [12, 0, 34, 5, 0, 18, 3];

export function readNights(sleep: Sleep, nights = 7, now = Date.now()): NightUse[] | null {
  const ranges = nightRanges(sleep.bedMin, sleep.wakeMin, nights, now);
  if (FokkoUsage) {
    if (!FokkoUsage.hasUsageAccess()) return null;
    const mins = FokkoUsage.getScreenMinutesIn(ranges.map((r) => [r.from, r.to]));
    return ranges.map((r, i) => ({ label: r.label, min: Math.round(mins[i] ?? 0) }));
  }
  if (Platform.OS === 'web') return ranges.map((r, i) => ({ label: r.label, min: FAKE[i % FAKE.length] }));
  return null;
}
