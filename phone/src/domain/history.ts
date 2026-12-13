// 지난 기록 전체(플러스): 끝난 집중을 주 단위로 묶는다. 최근 주가 앞. 집중 없던 주도 빈 줄로 남겨 흐름이 끊겨 보이게.
import { focusDays, weekStart } from './habits.ts';

export type WeekRow = { start: number; sessions: number; minutes: number; days: number };
const WEEK_MS = 7 * 86_400_000;

export function weeklyHistory(log: { start: number; end: number }[], now = Date.now()): WeekRow[] {
  if (!log.length) return [];
  const first = weekStart(Math.min(...log.map((x) => x.start)));
  const rows: WeekRow[] = [];
  // 서머타임 없는 한국 기준이지만 주 경계는 weekStart 로 다시 맞춰 하루 어긋남을 막는다
  for (let ws = weekStart(now); ws >= first; ws = weekStart(ws - WEEK_MS / 2)) {
    const end = ws + WEEK_MS;
    const inWeek = log.filter((x) => x.start >= ws && x.start < end);
    rows.push({ start: ws, sessions: inWeek.length, minutes: Math.round(inWeek.reduce((s, x) => s + (x.end - x.start), 0) / 60_000), days: focusDays(log, ws, end) });
  }
  return rows;
}
