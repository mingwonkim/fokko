// 근거 기반 습관 규칙(docs/v4/evidence-review.md 1·6·7·9·12절). 화면은 이 함수만 거쳐 숫자를 만든다.

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

/** 집중 길이 선택지(25분 고정 아님 — 9절: 25분이 최적이라는 근거 없음) */
export const FOCUS_LENGTHS = [10, 25, 50] as const;
/** '딱 5분만' 길이(6절) */
export const TRIAL_MIN = 5;
/** 잠 준비 잠금은 취침 60분 전부터(1절) */
export const WIND_DOWN_MIN = 60;
/** 기상 시각이 목표 ±30분 안이면 지킨 날(1절: 몇 분 늦었다고 실패 처리 금지) */
export const WAKE_OK_MIN = 30;

const mod = (m: number) => ((m % 1440) + 1440) % 1440;

/** 잠 준비 잠금 구간: 취침 60분 전 ~ 기상 */
export function sleepLockWindow(bedMin: number, wakeMin: number): { startMin: number; endMin: number } {
  return { startMin: mod(bedMin - WIND_DOWN_MIN), endMin: mod(wakeMin) };
}

const midnight = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const at = (day0: number, min: number) => day0 + min * 60_000;

export type Night = { label: string; from: number; to: number };

/**
 * 최근 n밤(오래된 것부터). 각 밤은 [취침 시각, 다음 기상 시각]. 이름은 그날 저녁의 요일.
 * 취침이 정오 전(예: 00:30)이면 다음 날 새벽으로 본다. 아직 시작 안 한 밤은 빼고, 진행 중이면 지금까지.
 */
export function nightRanges(bedMin: number, wakeMin: number, nights: number, now = Date.now()): Night[] {
  const out: Night[] = [];
  const today = midnight(now);
  for (let ago = nights; ago >= -1 && out.length < nights + 2; ago--) {
    const eve = addDays(today, -ago);
    const from = at(bedMin < 720 ? addDays(eve, 1) : eve, bedMin);
    if (from > now) continue;
    const to = Math.min(now, from + mod(wakeMin - bedMin) * 60_000);
    out.push({ label: DOW[new Date(eve).getDay()], from, to });
  }
  return out.slice(-nights);
}

/** 기상 기록 버튼을 보여 줄 때: 오늘 아직 안 눌렀고, 목표 기상 2시간 전 ~ 4시간 뒤 */
export function canLogWake(log: number[], wakeMin: number, now = Date.now()): boolean {
  const day0 = midnight(now);
  if (log.some((t) => t >= day0)) return false;
  const m = (now - day0) / 60_000;
  return m >= wakeMin - 120 && m <= wakeMin + 240;
}

export type WakeDay = { label: string; min: number | null; ok: boolean };

/** 최근 7일(오래된 날부터) 기상 기록 → 날마다 기상 시각과 ±30분 안인지, 기록한 날·지킨 날·평균 차이(분). */
export function wakeWeek(log: number[], wakeMin: number, now = Date.now()) {
  const today = midnight(now);
  const days: WakeDay[] = [];
  for (let ago = 6; ago >= 0; ago--) {
    const d0 = addDays(today, -ago);
    const t = log.find((x) => x >= d0 && x < addDays(d0, 1));
    const min = t == null ? null : Math.round((t - d0) / 60_000);
    days.push({ label: ago === 0 ? '오늘' : DOW[new Date(d0).getDay()], min, ok: min != null && Math.abs(min - wakeMin) <= WAKE_OK_MIN });
  }
  const logged = days.filter((d) => d.min != null);
  const avgDiff = logged.length ? Math.round(logged.reduce((s, d) => s + Math.abs((d.min as number) - wakeMin), 0) / logged.length) : 0;
  return { days, logged: logged.length, okDays: days.filter((d) => d.ok).length, avgDiff };
}

// ── 주 N회 목표(12절: 연속 일수 대신, 하루 빠져도 0으로 리셋하지 않음) ──

/** 이번 주 월요일 0시 */
export function weekStart(now = Date.now()): number {
  const d0 = midnight(now);
  const dow = (new Date(d0).getDay() + 6) % 7; // 0=월
  return addDays(d0, -dow);
}

/** [from,to) 안에서 1분 넘게 집중한 날(하루 단위) 수 */
export function focusDays(log: { start: number; end: number }[], from: number, to: number): number {
  return new Set(log.filter((x) => x.start >= from && x.start < to && x.end - x.start >= 60_000).map((x) => midnight(x.start))).size;
}

/** 이번 주 월~일 각 날 집중했는지 */
export function focusWeekDots(log: { start: number; end: number }[], now = Date.now()): boolean[] {
  const ws = weekStart(now);
  return Array.from({ length: 7 }, (_, i) => focusDays(log, addDays(ws, i), addDays(ws, i + 1)) > 0);
}

export type WeeklyGoal = { target: number; week: number; lowered: boolean };
export const GOAL_MIN = 1, GOAL_MAX = 7;

/**
 * 새 주가 되면 지난주를 본다: 목표를 못 채웠으면 한 칸 낮춘다(최소 1). 채웠으면 그대로.
 * 처음(week 0)이면 이번 주로만 맞춘다. 같은 주면 그대로.
 */
export function settleGoal(goal: WeeklyGoal, log: { start: number; end: number }[], now = Date.now()): WeeklyGoal {
  const cur = weekStart(now);
  if (goal.week === cur) return goal;
  if (!goal.week) return { ...goal, week: cur, lowered: false };
  const last = focusDays(log, addDays(cur, -7), cur);
  const target = last >= goal.target ? goal.target : Math.max(GOAL_MIN, goal.target - 1);
  return { target, week: cur, lowered: target < goal.target };
}

/** 원형 타이머: 남은 비율(0~1)만큼의 부채꼴 경로. 12시에서 시계 방향. */
export function wedgePath(cx: number, cy: number, r: number, ratio: number): string {
  const f = Math.min(1, Math.max(0, ratio));
  if (f <= 0) return '';
  if (f >= 0.9999) return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  const a = 2 * Math.PI * f;
  const x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
  return `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
}
