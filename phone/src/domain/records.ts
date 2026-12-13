// 집중 기록 숫자(옛 Fokko 기록 탭·성장 목표를 되살림, 12/14 주인님 결정). 화면은 이 함수들만 거쳐 숫자를 만든다.
// 시각은 모두 ms, 하루는 기기 시간 0시 기준.

export type Session = { start: number; end: number; task?: string; tag?: string; done?: boolean };
export type Period = 'day' | 'week' | 'month' | 'year';

const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const midnight = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const addDays = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const dayOf = midnight;
const weekStartOf = (t: number) => addDays(midnight(t), -((new Date(t).getDay() + 6) % 7)); // 월요일 0시

/** 기간 하나(offset 0 = 지금, -1 = 바로 전). label 은 화면 머리글 */
export function periodRange(p: Period, offset: number, now = Date.now()): { from: number; to: number; label: string } {
  const d = new Date(now);
  if (p === 'day') {
    const from = addDays(midnight(now), offset);
    const x = new Date(from);
    return { from, to: addDays(from, 1), label: offset === 0 ? '오늘' : offset === -1 ? '어제' : `${x.getMonth() + 1}월 ${x.getDate()}일 ${DOW[x.getDay()]}요일` };
  }
  if (p === 'week') {
    const from = addDays(weekStartOf(now), offset * 7);
    const a = new Date(from), b = new Date(addDays(from, 6));
    return { from, to: addDays(from, 7), label: offset === 0 ? '이번 주' : `${a.getMonth() + 1}/${a.getDate()} ~ ${b.getMonth() + 1}/${b.getDate()}` };
  }
  if (p === 'month') {
    const from = new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
    const x = new Date(from);
    return { from, to: new Date(x.getFullYear(), x.getMonth() + 1, 1).getTime(), label: offset === 0 ? '이번 달' : `${x.getFullYear()}년 ${x.getMonth() + 1}월` };
  }
  const y = d.getFullYear() + offset;
  return { from: new Date(y, 0, 1).getTime(), to: new Date(y + 1, 0, 1).getTime(), label: offset === 0 ? '올해' : `${y}년` };
}

/** 막대 칸: 일 = 시간대 24칸, 주 = 요일 7칸, 월 = 날짜, 연 = 12달 */
export function buckets(p: Period, from: number, to: number): { label: string; from: number; to: number }[] {
  const out: { label: string; from: number; to: number }[] = [];
  if (p === 'day') for (let h = 0; h < 24; h++) out.push({ label: `${h}`, from: from + h * 3_600_000, to: from + (h + 1) * 3_600_000 });
  else if (p === 'year') for (let m = 0; m < 12; m++) { const y = new Date(from).getFullYear(); out.push({ label: `${m + 1}`, from: new Date(y, m, 1).getTime(), to: new Date(y, m + 1, 1).getTime() }); }
  else for (let t = from; t < to; t = addDays(t, 1)) out.push({ label: p === 'week' ? DOW[new Date(t).getDay()] : `${new Date(t).getDate()}`, from: t, to: addDays(t, 1) });
  return out;
}

/** [from,to) 안으로 잘라 더한 집중 분 */
export function minutesIn(log: Session[], from: number, to: number): number {
  return log.reduce((s, x) => s + Math.max(0, Math.min(to, x.end) - Math.max(from, x.start)), 0) / 60_000;
}

/** 시작 시각이 [from,to) 안인 세션(최근 것 앞) */
export function sessionsIn(log: Session[], from: number, to: number): Session[] {
  return log.filter((x) => x.start >= from && x.start < to).sort((a, b) => b.start - a.start);
}

/** 태그별 집중 분(많은 것 앞). 태그 없는 집중은 tag null. 지운 태그도 id 그대로 묶는다 */
export function byTag(log: Session[], from: number, to: number): { tag: string | null; minutes: number }[] {
  const m = new Map<string | null, number>();
  for (const x of log) {
    const v = minutesIn([x], from, to);
    if (v > 0) m.set(x.tag ?? null, (m.get(x.tag ?? null) ?? 0) + v);
  }
  return [...m].map(([tag, minutes]) => ({ tag, minutes })).sort((a, b) => b.minutes - a.minutes);
}

/** 달력 칸 하나: 그날 집중 분과 진하기 0~4(0 = 안 함, 25·50·100분 문턱 — 옛 잔디 4단계) */
export function heatLevel(min: number): 0 | 1 | 2 | 3 | 4 {
  return min <= 0 ? 0 : min < 25 ? 1 : min < 50 ? 2 : min < 100 ? 3 : 4;
}

/** 그 달 달력: 월요일 시작 줄 단위, 앞뒤 빈칸은 null */
export function monthGrid(log: Session[], monthFrom: number): ({ day: number; date: number; minutes: number; level: number } | null)[] {
  const first = new Date(monthFrom);
  const lead = (first.getDay() + 6) % 7;
  const cells: ({ day: number; date: number; minutes: number; level: number } | null)[] = Array(lead).fill(null);
  for (let t = monthFrom; new Date(t).getMonth() === first.getMonth(); t = addDays(t, 1)) {
    const minutes = minutesIn(log, t, addDays(t, 1));
    cells.push({ day: t, date: new Date(t).getDate(), minutes, level: heatLevel(minutes) });
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** 골든타임: 시간대(0~23시)별 집중 분과 가장 많이 집중한 연속 2시간(없으면 null) */
export function goldenTime(log: Session[], from: number, to: number): { hours: number[]; best: { start: number; minutes: number } | null } {
  const hours = Array<number>(24).fill(0);
  for (const x of log) {
    const a = Math.max(from, x.start), b = Math.min(to, x.end);
    for (let t = a; t < b; ) {
      const h = new Date(t).getHours();
      const next = Math.min(b, new Date(t).setMinutes(60, 0, 0));
      hours[h] += (next - t) / 60_000;
      t = next;
    }
  }
  let best: { start: number; minutes: number } | null = null;
  for (let h = 0; h < 23; h++) {
    const m = hours[h] + hours[h + 1];
    if (m > 0 && (!best || m > best.minutes)) best = { start: h, minutes: m };
  }
  return { hours, best };
}

// ── 목표·연속 집중(옛 성장 규칙): 하루·주 목표(분), 끝까지 마친 집중이 있는 날이 이어지면 연속.
// 프리즈(옛 얼음): 빠진 하루를 자동으로 메운다. 최대 2개, 주 목표를 채우면 1개 받는다(처음엔 1개).

export type Goals = { dailyMin: number; weeklyMin: number };
export const GOAL_LIMITS = { daily: [10, 180], weekly: [25, 1260] } as const;
export const DEFAULT_GOALS: Goals = { dailyMin: 25, weeklyMin: 125 };
export const FREEZE_MAX = 2;
export type Freeze = { count: number; days: number[]; through: number; earnedWeeks: number[] };
export const NEW_FREEZE: Freeze = { count: 1, days: [], through: 0, earnedWeeks: [] };

/** 연속으로 치는 날: 끝까지 마친 집중이 있는 날(중간에 그만둔 것은 안 침, 옛 기록은 done 없음 = 마침) */
export function activeDays(log: Session[]): Set<number> {
  return new Set(log.filter((x) => x.done !== false).map((x) => midnight(x.start)));
}

function runEndingAt(day: number, active: Set<number>, frozen: Set<number>): number {
  let n = 0;
  for (let d = day; ; d = addDays(d, -1)) {
    if (active.has(d)) n++;
    else if (!frozen.has(d)) return n;
  }
}

/** 지금 연속 일수. 오늘 아직 안 했으면 어제까지의 연속을 그대로 보여 준다 */
export function streak(log: Session[], fz: Freeze, now = Date.now()): number {
  const active = activeDays(log), today = midnight(now);
  return runEndingAt(active.has(today) ? today : addDays(today, -1), active, new Set(fz.days));
}

/**
 * 어제까지 빠진 날을 프리즈로 메우고(이어지던 연속이 있을 때만), 그다음 주 목표를 채운 주마다 1개 준다.
 * 메우기를 먼저 하는 건 이번에 받은 프리즈가 지난 공백에 쓰이지 않게(옛 규칙). 여러 번 불러도 같다.
 */
export function settleFreeze(fz: Freeze, log: Session[], goals: Goals, now = Date.now()): Freeze {
  const active = activeDays(log);
  const yesterday = addDays(midnight(now), -1);
  let { count, days, through, earnedWeeks } = fz;
  if (!through) through = yesterday; // 처음: 지난 날은 소급하지 않는다
  for (let d = addDays(through, 1); d <= yesterday; d = addDays(d, 1)) {
    if (count > 0 && !active.has(d) && runEndingAt(addDays(d, -1), active, new Set(days)) > 0) {
      count--;
      days = [...days, d];
    }
  }
  const ws = weekStartOf(now);
  if (!earnedWeeks.includes(ws) && minutesIn(log.filter((x) => x.done !== false), ws, addDays(ws, 7)) >= goals.weeklyMin) {
    earnedWeeks = [...earnedWeeks, ws].slice(-10);
    count = Math.min(FREEZE_MAX, count + 1);
  }
  const next = { count, days: days.slice(-60), through: yesterday, earnedWeeks };
  return JSON.stringify(next) === JSON.stringify(fz) ? fz : next;
}

/** 오늘·이번 주 목표 진행(분, 진행 중 집중 포함은 부르는 쪽이 log 에 넣어 준다) */
export function goalProgress(log: Session[], goals: Goals, now = Date.now()) {
  const today = midnight(now), ws = weekStartOf(now);
  const day = Math.round(minutesIn(log, today, addDays(today, 1)));
  const week = Math.round(minutesIn(log, ws, addDays(ws, 7)));
  return { day, week, dayDone: day >= goals.dailyMin, weekDone: week >= goals.weeklyMin };
}

/** 집중 길이: 5분 단위 10~180분(옛 링과 같은 범위) */
export const LEN_MIN = 10, LEN_MAX = 180, LEN_STEP = 5;
export const clampLen = (m: number) => Math.min(LEN_MAX, Math.max(LEN_MIN, Math.round(m / LEN_STEP) * LEN_STEP));

/** 시작 뒤 이만큼은 기록 없이 취소할 수 있다(옛 규칙) */
export const CANCEL_MS = 10_000;
/** 휴식 길이 선택지 */
export const REST_LENGTHS = [5, 10, 15] as const;
