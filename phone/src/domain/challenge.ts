// 플러스 '챌린지 참여권'(항목 119, docs/v6/plus-week/design.md). 순수 함수만 — 화면·저장·서버는 data/challenge.
// 한 번 낸 참여비로 첫 1주 플러스 + 챌린지. 그 주에 성공하면 다음 1주 플러스가 무료로 이어지고, 실패하면 그 주가 끝날 때 끝난다.
// 성공 = 도장(하루 미션 3개 중 2개) 주차별 개수 + 스크린타임을 참여 기준보다 주차별 비율만큼 줄이기, 둘 다.
// 실패 방어권: 참여할 때 1개 들고 시작(그래서 최소 2주 보장), 4주 연속 성공 때 없으면 1개(최대 1개). 실패한 주에 자동으로 써서 연속이 끊기지 않는다. 사고팔지 않는다.
// (집중 연속의 '프리즈'와는 다른 것 — 이름·아이콘을 섞지 않는다.)
import { addDays, dayOf } from './records.ts';

const DAY = 86_400_000;

// ── 주차별 난이도(설계 4절). 숫자는 이 표 하나만 고친다 ──
export type Level = { cutPct: number; stamps: number; focusPlus: number };
const LEVELS: { from: number; level: Level }[] = [
  { from: 1, level: { cutPct: 10, stamps: 4, focusPlus: 0 } },
  { from: 2, level: { cutPct: 15, stamps: 5, focusPlus: 0 } },
  { from: 3, level: { cutPct: 20, stamps: 5, focusPlus: 5 } },
  { from: 5, level: { cutPct: 25, stamps: 6, focusPlus: 10 } },
  { from: 9, level: { cutPct: 30, stamps: 6, focusPlus: 10 } },
];
export const levelOf = (week: number): Level => [...LEVELS].reverse().find((l) => week >= l.from)!.level;

/** 바닥: 목표 하루 평균이 이보다 낮아지면 '이만큼 이하 유지'로 바꾼다(설계 6절 5) */
export const FLOOR_MIN = 120;
/** 기준이 없는 주(아이폰 첫 주)는 스크린타임 대신 도장을 이만큼 */
export const NO_BASELINE_STAMPS = 6;
/** 하루 미션 중 이만큼 하면 그날 도장 */
export const STAMP_NEED = 2;
/** 방어권: 처음 1개(주인님 12/17 — 1주차에 실패해도 2주차가 이어져 '최소 2주 보장'), 연속 성공 이만큼마다 1개, 최대 보유 */
export const SHIELD_START = 1;
export const SHIELD_EVERY = 4;
export const SHIELD_MAX = 1; // 주인님 12/17: 최대 1개. 4주 연속 성공 때 이미 있으면 더 쌓이지 않는다
/** 참여권 하나로 받는 플러스 최소 주 수(처음 방어권 덕분) */
export const MIN_WEEKS = 1 + SHIELD_START;
/** 아이폰 기준값: 하루 기록이 이만큼 있어야 평균을 믿는다 */
export const BASELINE_MIN_DAYS = 5;

/** 목표 하루 평균(분). 기준이 없으면 null(스크린타임 조건 없이 도장만) */
export function targetAvg(baselineMin: number | null, week: number): number | null {
  if (baselineMin === null) return null;
  return Math.max(FLOOR_MIN, Math.round(baselineMin * (1 - levelOf(week).cutPct / 100)));
}
/** 바닥에 닿아 '유지' 모드인지 */
export const keepMode = (baselineMin: number | null, week: number) => targetAvg(baselineMin, week) === FLOOR_MIN;

/** 그 주에 필요한 도장 수 */
export const stampsNeed = (baselineMin: number | null, week: number) => (baselineMin === null ? Math.max(NO_BASELINE_STAMPS, levelOf(week).stamps) : levelOf(week).stamps);

/** 참여 직전 7일에서 기준값(하루 평균). 아는 날이 5일 미만이면 null */
export function baselineFrom(days: (number | null)[]): number | null {
  const known = days.filter((m): m is number => m !== null);
  return known.length >= BASELINE_MIN_DAYS ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null;
}

// ── 하루 미션 ──
export type MissionId = 'focusGoal' | 'focusFull' | 'twoFocus' | 'taskDone' | 'keepLimit';
/** 그날 기록. screenMin 은 모르면 null. final = 그날이 끝남(한계 지키기는 끝난 날만 확정) */
export type DayFacts = { focusMin: number; fullFocus: number; tasksDone: number; screenMin: number | null; final: boolean };
export type MissionState = 'done' | 'todo' | 'keeping' | 'missed';
export type Mission = { id: MissionId; title: string; state: MissionState };
export type DayGoals = { dailyMin: number; limitMin: number };

/** 고정 1개(하루 목표 집중) + 날마다 돌아가는 2개. 사용 시간을 못 재는 기기는 '한계 지키기'를 빼고 고른다 */
export function missionIds(day: number, canMeasure: boolean): MissionId[] {
  const pool: MissionId[] = canMeasure ? ['focusFull', 'keepLimit', 'taskDone', 'twoFocus'] : ['focusFull', 'taskDone', 'twoFocus'];
  const pairs: [MissionId, MissionId][] = [];
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) pairs.push([pool[i], pool[j]]);
  const n = Math.round(dayOf(day) / DAY);
  return ['focusGoal', ...pairs[((n % pairs.length) + pairs.length) % pairs.length]];
}

const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`);

export function missionsOn(day: number, f: DayFacts, g: DayGoals, week: number, canMeasure: boolean): Mission[] {
  const focusGoal = g.dailyMin + levelOf(week).focusPlus;
  const until = (ok: boolean): MissionState => (ok ? 'done' : f.final ? 'missed' : 'todo');
  return missionIds(day, canMeasure).map((id) => {
    switch (id) {
      case 'focusGoal': return { id, title: `집중 ${fmtMin(focusGoal)} 하기`, state: until(f.focusMin >= focusGoal) };
      case 'focusFull': return { id, title: '집중 1번 끝까지 마치기', state: until(f.fullFocus >= 1) };
      case 'twoFocus': return { id, title: '집중 2번 끝까지 마치기', state: until(f.fullFocus >= 2) };
      case 'taskDone': return { id, title: '할 일 하나 끝내기', state: until(f.tasksDone >= 1) };
      case 'keepLimit': {
        const state: MissionState = f.screenMin === null || f.screenMin > g.limitMin ? (f.final || f.screenMin !== null ? 'missed' : 'todo') : f.final ? 'done' : 'keeping';
        return { id, title: `폰 하루 ${fmtMin(g.limitMin)} 안으로 쓰기`, state };
      }
    }
  });
}

export const stampedOn = (ms: Mission[]) => ms.filter((m) => m.state === 'done').length >= STAMP_NEED;

// ── 연속 기록 ──
export type WeekResult = {
  week: number;
  ok: boolean;
  stamps: number;
  stampsNeed: number;
  screenAvg: number | null; // 그 주 하루 평균(모르면 null)
  target: number | null; // 목표 하루 평균(기준 없으면 null)
  screenOk: boolean;
  graceUsed: boolean; // 측정이 끊긴 주를 한 번 봐줌
  shieldUsed: boolean; // 실패했지만 방어권으로 이어 감
  shieldEarned: boolean; // 이번 성공으로 방어권을 받음
  forced?: boolean; // 개발판 시험 스위치로 넘김
};

export type ChallengeRun = {
  id: string; // 참여권 결제 ID(iOS 거래 ID · Android purchaseToken) — 서버 열쇠
  platform: 'ios' | 'android' | 'web';
  status: 'active' | 'ended';
  boughtAt: number; // 결제 시각(이때부터 플러스)
  week: number; // 지금 몇 주째(1부터)
  weekStart: number; // 이번 주 첫날 0시(기기 시간)
  baselineMin: number | null; // 참여 직전 하루 평균(분). 연속 기간 동안 그대로
  screens: Record<string, number>; // 날(0시 ms) → 그날 본 가장 큰 사용 분(아이폰 기록 덮어쓰기 대비)
  stamped: number[]; // 도장 받은 날(0시 ms). 한 번 받으면 지워지지 않는다
  shield: number; // 실패 방어권(0~SHIELD_MAX)
  clean: number; // 방어권까지 이어 온 연속 성공 주(0~SHIELD_EVERY-1)
  graceUsed: boolean;
  best: number; // 가장 길게 이어 간 주
  endedAt?: number;
  consumed?: boolean; // Android: 끝난 참여권을 소모해 다시 살 수 있게 했는지
  results: WeekResult[]; // 최근 판정(앞이 오래된 것, 최근 12개)
  seen: number; // 화면에서 본 판정 개수(results 기준 마지막 week). 새 결과 알림용
};

/** 첫 주 시작: 정오 전에 사면 오늘, 뒤면 내일 0시(플러스는 산 순간부터 열리므로 7일보다 짧아지지 않는다) */
export function firstWeekStart(now: number): number {
  return new Date(now).getHours() < 12 ? dayOf(now) : addDays(dayOf(now), 1);
}

export function newRun(id: string, platform: ChallengeRun['platform'], baselineMin: number | null, now: number): ChallengeRun {
  return { id, platform, status: 'active', boughtAt: now, week: 1, weekStart: firstWeekStart(now), baselineMin, screens: {}, stamped: [], shield: SHIELD_START, clean: 0, graceUsed: false, best: 0, results: [], seen: 0 };
}

export const weekEnd = (r: ChallengeRun) => addDays(r.weekStart, 7);
export const weekDays = (r: ChallengeRun) => Array.from({ length: 7 }, (_, i) => addDays(r.weekStart, i));

/** 참여권이 지금 플러스를 열어 주는지 */
export const challengePlus = (r: ChallengeRun | null, now: number) => !!r && r.status === 'active' && now < weekEnd(r);

/** 그날 본 사용 분을 남긴다(더 큰 값만, 최근 21일) */
export function noteScreen(r: ChallengeRun, day: number, min: number | null): ChallengeRun {
  const k = String(dayOf(day));
  if (min === null || (r.screens[k] ?? -1) >= min) return r;
  const screens = Object.fromEntries(Object.entries({ ...r.screens, [k]: min }).sort(([a], [b]) => Number(a) - Number(b)).slice(-21));
  return { ...r, screens };
}

/** 도장 찍기(이미 있으면 그대로) */
export function stamp(r: ChallengeRun, day: number): ChallengeRun {
  const d = dayOf(day);
  return r.stamped.includes(d) ? r : { ...r, stamped: [...r.stamped, d].slice(-60) };
}

export const stampsThisWeek = (r: ChallengeRun) => weekDays(r).filter((d) => r.stamped.includes(d)).length;

/** 이번 주 사용 하루 평균(아는 날만, 어림)과 아는 날 수 */
export function weekScreen(r: ChallengeRun, upto = weekEnd(r)): { avg: number | null; known: number } {
  const vals = weekDays(r).filter((d) => d < upto).map((d) => r.screens[String(d)]).filter((m): m is number => m !== undefined);
  return { avg: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null, known: vals.length };
}

/** 이번 주 판정(주가 끝났을 때). 사용 기록이 빠진 날이 있으면 연속 기간에 한 번만 봐준다 */
export function judge(r: ChallengeRun): WeekResult {
  const need = stampsNeed(r.baselineMin, r.week);
  const stamps = stampsThisWeek(r);
  const target = targetAvg(r.baselineMin, r.week);
  const { avg, known } = weekScreen(r);
  let screenOk = true, graceUsed = false;
  if (target !== null) {
    if (known < 7) { screenOk = !r.graceUsed; graceUsed = !r.graceUsed; }
    else screenOk = avg! <= target;
  }
  const ok = stamps >= need && screenOk;
  return { week: r.week, ok, stamps, stampsNeed: need, screenAvg: avg, target, screenOk, graceUsed, shieldUsed: false, shieldEarned: false };
}

/** 판정 결과를 연속 기록에 반영: 성공·방어권이면 다음 주, 아니면 끝 */
export function applyResult(r: ChallengeRun, res: WeekResult): ChallengeRun {
  const end = weekEnd(r);
  // 아이폰 첫 주처럼 기준이 없었으면 그 주에 잰 값이 기준이 된다
  const baselineMin = r.baselineMin ?? (weekScreen(r).known >= BASELINE_MIN_DAYS ? weekScreen(r).avg : null);
  let out: WeekResult = res;
  let next: ChallengeRun;
  if (res.ok) {
    const clean = r.clean + 1;
    const earned = clean >= SHIELD_EVERY && r.shield < SHIELD_MAX;
    out = { ...res, shieldEarned: earned };
    next = { ...r, week: r.week + 1, weekStart: end, baselineMin, clean: clean >= SHIELD_EVERY ? 0 : clean, shield: earned ? r.shield + 1 : r.shield, best: Math.max(r.best, r.week) };
  } else if (r.shield > 0) {
    out = { ...res, shieldUsed: true };
    next = { ...r, week: r.week + 1, weekStart: end, baselineMin, clean: 0, shield: r.shield - 1, best: Math.max(r.best, r.week) };
  } else {
    next = { ...r, status: 'ended', endedAt: end, best: Math.max(r.best, r.week - 1) };
  }
  return { ...next, graceUsed: r.graceUsed || res.graceUsed, results: [...r.results, out].slice(-12) };
}

/** 지난 주들을 차례로 판정(앱을 며칠 안 켰어도). 여러 번 불러도 같다 */
export function settle(r: ChallengeRun, now: number): ChallengeRun {
  let cur = r;
  while (cur.status === 'active' && now >= weekEnd(cur)) cur = applyResult(cur, judge(cur));
  return cur;
}

/** 개발판 시험 스위치: 이번 주를 성공/실패로 바로 넘긴다(방어권 규칙은 그대로) */
export function forceWeek(r: ChallengeRun, ok: boolean): ChallengeRun {
  const res = judge(r);
  return applyResult(r, { ...res, ok, forced: true });
}

/** 아직 안 본 판정들 */
export const unseen = (r: ChallengeRun | null) => (r ? r.results.filter((x) => x.week > r.seen) : []);
export const markSeen = (r: ChallengeRun): ChallengeRun => (r.results.length ? { ...r, seen: r.results[r.results.length - 1].week } : r);

/** 무엇이 모자랐는지 한 줄씩(실패 화면) */
export function shortfalls(res: WeekResult): string[] {
  const out: string[] = [];
  if (res.stamps < res.stampsNeed) out.push(`도장 ${res.stamps}/${res.stampsNeed}개`);
  if (!res.screenOk) out.push(res.screenAvg !== null && res.target !== null && res.screenAvg > res.target ? `폰 하루 평균 ${fmtMin(res.screenAvg)} · 목표 ${fmtMin(res.target)} 이하` : '사용 시간을 재지 못한 날이 있었어요');
  return out;
}

/** 알림 계획: 마지막 날 아침(도장이 모자랄 때만)·판정 다음 날 아침 */
export function notices(r: ChallengeRun | null, now: number): { id: string; at: number; body: string }[] {
  if (!r || r.status !== 'active') return [];
  const out: { id: string; at: number; body: string }[] = [];
  const last = addDays(r.weekStart, 6) + 9 * 3_600_000;
  const left = stampsNeed(r.baselineMin, r.week) - stampsThisWeek(r);
  if (last > now && left > 0) out.push({ id: 'challenge-eve', at: last, body: left === 1 ? '오늘 밤 12시에 이번 주 챌린지를 판정해요. 도장 1개만 더 받으면 돼요.' : `오늘 밤 12시에 판정해요. 도장 ${left}개가 더 필요해요.` });
  const result = weekEnd(r) + 9 * 3_600_000;
  if (result > now) out.push({ id: 'challenge-result', at: result, body: `챌린지 ${r.week}주째 결과가 나왔어요.` });
  return out;
}

export { fmtMin as challengeMin };
