// 아이폰 잠금 계획(순수 함수). react-native-device-activity 는 차단 목록이 하나라
// "구간 끝 → 풀기"가 다른 이유의 잠금까지 지운다. 그래서 잠금 시간은 주 단위 분 구간으로 펼쳐 겹치면 합치고,
// 하루 한계에 이미 닿았으면 잠금 시간 끝의 풀기를 자정 전엔 하지 않는다. (brainrot iosPlan 을 옮김)
// 요일은 0=일 (Fokko 화면 값 0=월 은 부르는 쪽에서 바꾼다).

export const WEEK = 7 * 1440;
export const MAX_MONITORS = 20; // 앱·확장 합산 DeviceActivity 감시 상한

export type Sched = { startMin: number; endMin: number; days: number[]; enabled: boolean };
export type Window = { start: number; end: number };
export type MonitorTime = { weekday?: number; hour: number; minute: number };
export type ScheduleMonitor = { name: string; start: MonitorTime; end: MonitorTime };
export type IosPlan = { alwaysBlocked: boolean; monitors: ScheduleMonitor[]; dailyReset: boolean; resets: ScheduleMonitor[] };

export function scheduleWindows(schedules: Sched[]): Window[] {
  const raw: Window[] = [];
  for (const s of schedules) {
    if (!s.enabled) continue;
    for (const d of s.days) {
      const start = d * 1440 + s.startMin;
      const len = s.startMin === s.endMin ? 1440 : (s.endMin - s.startMin + 1440) % 1440;
      raw.push({ start, end: start + len });
    }
  }
  return mergeWindows(raw);
}

/** 원형(주) 구간 합치기. 결과는 start 오름차순. 한 주 전체면 [{0, WEEK}] */
export function mergeWindows(ws: Window[]): Window[] {
  if (!ws.length) return [];
  const out: Window[] = [];
  for (const w of [...ws].sort((a, b) => a.start - b.start)) {
    const last = out[out.length - 1];
    if (last && w.start <= last.end) last.end = Math.max(last.end, w.end);
    else out.push({ ...w });
  }
  if (out.length > 1) {
    const last = out[out.length - 1];
    const first = out[0];
    if (last.end - WEEK >= first.start) {
      last.end = Math.max(last.end, first.end + WEEK);
      out.shift();
    }
  }
  if (out.some((w) => w.end - w.start >= WEEK)) return [{ start: 0, end: WEEK }];
  return out;
}

const toTime = (mow: number, withWeekday: boolean): MonitorTime => {
  const m = ((mow % WEEK) + WEEK) % WEEK;
  const t = { hour: Math.floor((m % 1440) / 60), minute: m % 60 };
  return withWeekday ? { weekday: Math.floor(m / 1440) + 1, ...t } : t; // iOS weekday 1 = 일요일
};

/** 요일별(0=일) 0시가 잠금 시간 안인가 — 안이면 0시에 풀지 않는다(그 구간 끝이 푼다) */
export function midnightCovered(ws: Window[]): boolean[] {
  return Array.from({ length: 7 }, (_, d) => {
    const t = d * 1440;
    return ws.some((w) => (w.start <= t && t < w.end) || (w.start <= t + WEEK && t + WEEK < w.end));
  });
}

export function planSchedules(schedules: Sched[]): IosPlan {
  const ws = scheduleWindows(schedules);
  const covered = midnightCovered(ws);
  const dailyReset = covered.every((c) => !c);
  const resets: ScheduleMonitor[] = dailyReset || covered.every((c) => c)
    ? []
    : covered.flatMap((c, d) => (c ? [] : [{ name: `reset${d + 1}`, start: { weekday: d + 1, hour: 0, minute: 0 }, end: { weekday: d + 1, hour: 0, minute: 15 } }]));
  if (ws.length === 1 && ws[0].start === 0 && ws[0].end === WEEK) return { alwaysBlocked: true, monitors: [], dailyReset, resets };
  if (ws.length === 7) {
    const f = ws[0];
    if (ws.every((w, i) => w.start - i * 1440 === f.start && w.end - w.start === f.end - f.start)) {
      return { alwaysBlocked: false, monitors: [{ name: 'schedDaily', start: toTime(f.start, false), end: toTime(f.end, false) }], dailyReset, resets };
    }
  }
  return { alwaysBlocked: false, monitors: ws.map((w, i) => ({ name: `sched${i}`, start: toTime(w.start, true), end: toTime(w.end, true) })), dailyReset, resets };
}

export function scheduleActive(schedules: Sched[], now: Date): boolean {
  const mow = now.getDay() * 1440 + now.getHours() * 60 + now.getMinutes();
  return scheduleWindows(schedules).some((w) => (w.start <= mow && mow < w.end) || (w.start <= mow + WEEK && mow + WEEK < w.end));
}

export function nextMidnight(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
}

/** 지금 바로 잠가야 하나 + 한계에 닿았으면 잠금 시간 끝의 풀기를 자정까지 미룸 */
export function lockNow(o: { schedules: Sched[]; limitMin: number; usedMin: number | null; focusUntil: number; now: number }) {
  const limitReached = o.limitMin > 0 && o.usedMin !== null && o.usedMin >= o.limitMin;
  return {
    block: o.focusUntil > o.now || limitReached || scheduleActive(o.schedules, new Date(o.now)),
    limitReached,
    holdEndsUntil: limitReached ? nextMidnight(o.now) : null,
  };
}

/** 임계값 이벤트 이름(밑줄 금지 — 라이브러리 getEvents 가 '_' 로 자른다). 측정 t60, 쇼츠 s15, 웹툰 w20 */
export const eventName = (prefix: string, min: number) => `${prefix}${min}`;

/** 그날 닿은 가장 큰 임계값(분). 없으면 null */
export function reachedOn(events: { name: string; at: number }[], prefix: string, dayStart: number): number | null {
  let max: number | null = null;
  for (const e of events) {
    const m = /^([a-z])(\d+)$/.exec(e.name);
    if (!m || m[1] !== prefix || e.at < dayStart || e.at >= dayStart + 86_400_000) continue;
    max = Math.max(max ?? 0, Number(m[2]));
  }
  return max;
}

/** 화면 시간 측정 임계값: 한계까지 15분 간격, 넘은 뒤 12시간까지 30분 간격 */
export function thresholds(limitMin: number): number[] {
  const out: number[] = [];
  const lim = Math.max(limitMin, 15);
  for (let m = 15; m < lim; m += 15) out.push(m);
  for (let m = lim; m <= 720; m += 30) out.push(m);
  return out;
}

/** (A) 쇼츠·웹툰 앱 누적 시간 간격(분) — 느슨·보통·엄격. 웹툰은 한 화 ≈ 4분 */
export const IOS_NUDGE_EVERY = { shorts: [20, 15, 10], webtoonMinPerEp: 4 } as const;
export const webtoonEvery = (eps: number) => Math.max(5, eps * IOS_NUDGE_EVERY.webtoonMinPerEp);

/** 누적 N분마다(3시간까지) 한 번씩 */
export function nudgeSteps(every: number, upTo = 180): number[] {
  const out: number[] = [];
  for (let m = every; m <= upTo; m += every) out.push(m);
  return out;
}

/** 짧은 구간(집중·잠깐 열기)도 감시 최소 15분을 맞추려고 시작을 앞당긴다 — 끝 시각은 그대로 */
export function minInterval(now: number, end: number, minMin = 15): { start: number; end: number } {
  return { start: Math.min(now, end - minMin * 60_000), end };
}

/** (B) 단축어로 센 앱 열기 기록에서 최근 60초 안 횟수 */
export function opensInLastMinute(opens: number[], now: number): number {
  return opens.filter((t) => t > now - 60_000 && t <= now).length;
}
