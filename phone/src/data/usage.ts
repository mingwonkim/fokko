// 실제 사용 시간(Android 사용 정보). 네이티브 모듈이 없으면(웹·iOS·Expo Go) 가짜 데이터로 떨어진다.
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { FokkoUsage, type AppMinutes } from '../../modules/fokko-usage';
import { bestRun, keptDay, type Usage } from '@/domain/rules';
import * as fake from '@/data/fake';
import { focusMinutesBetween, focusRangesToday, getSettings, LOCKED_PACKAGES } from '@/data/settings';
import { iosScreenTime, isAuthorized, onAuthChange, screenMinOn } from '@/data/screentime';

export const nativeUsage = FokkoUsage != null;

export type Today = {
  usage: Usage;
  apps: AppMinutes[];
  /** true = 기기에서 잰 값, false = 가짜 데이터 */
  live: boolean;
  /** 네이티브는 있는데 '사용 정보 접근' 권한이 없음 */
  needsAccess: boolean;
  /** iOS: 15~30분 단위 어림값(화면에 '약') */
  approx?: boolean;
};

const FAKE_TODAY: Today = { usage: fake.today, apps: [], live: false, needsAccess: false };
const ZERO = { screenOnMin: 0, callMin: 0, fokkoFocusMin: 0, studyMin: 0 };

/** iOS: '모든 앱' 측정 범위의 임계값 기록. 공부 앱·통화는 뺄 수 없다(앱별 숫자는 보고서 확장 안에서만 보임). */
function readTodayIos(): Today {
  const m = isAuthorized() ? screenMinOn(0) : null;
  if (m === null) return { usage: ZERO, apps: [], live: false, needsAccess: true };
  return { usage: { ...ZERO, screenOnMin: m }, apps: [], live: true, needsAccess: false, approx: true };
}

async function readToday(): Promise<Today> {
  if (iosScreenTime) return readTodayIos();
  if (!FokkoUsage) return FAKE_TODAY;
  // 권한이 없으면 가짜 숫자를 보여 주지 않는다(실기기에서 남의 숫자로 보이면 안 됨)
  if (!FokkoUsage.hasUsageAccess()) return { usage: { screenOnMin: 0, callMin: 0, fokkoFocusMin: 0, studyMin: 0 }, apps: [], live: false, needsAccess: true };
  const t = await FokkoUsage.getToday();
  const s = getSettings();
  // 집중 중 Fokko 가 앞에 있던 시간은 사용 시간에서 뺀다(PRD 5-3)
  const fokkoFocusMin = FokkoUsage.getSelfMinutesIn(focusRangesToday(s));
  const study = new Set(s.study);
  const studyMin = t.apps.filter((a) => study.has(a.packageName)).reduce((n, a) => n + a.minutes, 0);
  return {
    usage: { screenOnMin: t.screenOnMin, callMin: t.callMin, fokkoFocusMin, studyMin },
    apps: t.apps,
    live: true,
    needsAccess: false,
  };
}

/** 앱이 앞으로 올 때와 1분마다 다시 읽는다(설정에서 권한 켜고 돌아온 경우 포함). */
export function useToday(): Today & { refresh: () => void } {
  const [today, setToday] = useState<Today>(FAKE_TODAY);
  const refresh = useCallback(() => { readToday().then(setToday).catch(() => setToday(FAKE_TODAY)); }, []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    const timer = setInterval(refresh, 60_000);
    // 아이폰: 앱이 막 켜졌을 땐 스크린 타임 허용 상태가 아직 옛값일 수 있어, 바뀌면 바로 다시 읽는다
    const off = onAuthChange(refresh);
    return () => { sub.remove(); clearInterval(timer); off(); };
  }, [refresh]);
  return { ...today, refresh };
}

export function openUsageAccessSettings() {
  FokkoUsage?.openUsageAccessSettings();
}

const DAY = ['일', '월', '화', '수', '목', '금', '토'];
export type DayRow = { day: string; usedMin: number; focusMin: number };

/** 최근 7일(오래된 날부터, 마지막이 오늘) + 그 앞 7일 평균·최근 14일 최고 연속. 집중은 Fokko 기록에서. */
export function readWeek(limitMin: number, now = new Date()): { week: DayRow[]; lastWeekAvgMin: number; bestStreak: number; live: boolean } {
  if (iosScreenTime) return readWeekIos(limitMin, now);
  if (!FokkoUsage || !FokkoUsage.hasUsageAccess()) return { week: fake.week, lastWeekAvgMin: fake.lastWeekAvgMin, bestStreak: fake.bestStreak, live: false };
  const mins = FokkoUsage.getDailyScreen(14).map(Math.round);
  const prev = mins.slice(0, 7);
  const cur = mins.slice(7);
  return {
    week: cur.map((m, i) => {
      const ago = cur.length - 1 - i;
      const d = new Date(now); d.setDate(now.getDate() - ago);
      d.setHours(0, 0, 0, 0);
      const focusMin = Math.round(focusMinutesBetween(getSettings(), d.getTime(), d.getTime() + 86_400_000));
      return { day: ago === 0 ? '오늘' : DAY[d.getDay()], usedMin: m, focusMin };
    }),
    lastWeekAvgMin: Math.round(prev.reduce((a, b) => a + b, 0) / prev.length),
    bestStreak: bestRun(mins.slice(0, -1).map((m) => keptDay(m, limitMin))),
    live: true,
  };
}

/** iOS: 임계값 기록이 남은 날만(없으면 0으로 그림). 지난 날은 '정확하거나 모름'. */
function readWeekIos(limitMin: number, now: Date) {
  const mins = Array.from({ length: 14 }, (_, i) => screenMinOn(13 - i));
  const cur = mins.slice(7);
  const prev = mins.slice(0, 7).filter((m): m is number => m !== null);
  return {
    week: cur.map((m, i) => {
      const ago = cur.length - 1 - i;
      const d = new Date(now); d.setDate(now.getDate() - ago); d.setHours(0, 0, 0, 0);
      const focusMin = Math.round(focusMinutesBetween(getSettings(), d.getTime(), d.getTime() + 86_400_000));
      return { day: ago === 0 ? '오늘' : DAY[d.getDay()], usedMin: m ?? 0, focusMin };
    }),
    lastWeekAvgMin: prev.length ? Math.round(prev.reduce((a, b) => a + b, 0) / prev.length) : 0,
    bestStreak: bestRun(mins.slice(0, -1).filter((m): m is number => m !== null).map((m) => keptDay(m, limitMin))),
    live: mins.some((m) => m !== null),
  };
}

/** 최근 n일 하루 사용 분(오래된 날부터, 마지막이 오늘). 모르는 날은 null. 웹 시안은 가짜 주 */
export function dailyScreens(n: number): (number | null)[] {
  if (iosScreenTime) return Array.from({ length: n }, (_, i) => (isAuthorized() ? screenMinOn(n - 1 - i) : null));
  if (FokkoUsage) return FokkoUsage.hasUsageAccess() ? FokkoUsage.getDailyScreen(n).map(Math.round) : Array(n).fill(null);
  const w = fake.week.map((d) => d.usedMin);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? w[6] : w[i % 6]));
}
export function lockedAppMinutes(apps: AppMinutes[]): Record<string, number> {
  const by = new Map(apps.map((a) => [a.packageName, a.minutes]));
  return Object.fromEntries(Object.entries(LOCKED_PACKAGES).map(([id, pkgs]) => [id, pkgs.reduce((s, p) => s + (by.get(p) ?? 0), 0)]));
}
