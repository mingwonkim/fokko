// PRD 5장 규칙. 화면은 이 함수만 거쳐 숫자를 만든다(가짜 데이터든 실제 측정값이든).

export const LIMIT_LADDER = [120, 180, 240, 300, 360, 480] as const;

export type MascotState = 'clear' | 'wobbly' | 'dizzy' | 'reeling' | 'focus' | 'praise';

export type Usage = {
  screenOnMin: number;
  callMin: number; // Android만, iOS는 0
  fokkoFocusMin: number; // 집중 타이머가 돌아가는 동안 Fokko가 앞에 있던 시간
  studyMin: number;
};

/** 겹침은 측정 단계에서 이미 한 번만 셌다고 본다. 음수는 0. */
export function countedMinutes(u: Usage): number {
  return Math.max(0, u.screenOnMin - u.callMin - u.fokkoFocusMin - u.studyMin);
}

export function excludedMinutes(u: Usage): number {
  return u.screenOnMin - countedMinutes(u);
}

export function remainingMinutes(u: Usage, limitMin: number): number {
  return Math.max(0, limitMin - countedMinutes(u));
}

export function mascotState(usedMin: number, limitMin: number, focusing = false): MascotState {
  if (focusing) return 'focus';
  const r = usedMin / limitMin;
  if (r >= 0.9) return 'reeling';
  if (r >= 0.75) return 'dizzy';
  if (r >= 0.5) return 'wobbly';
  return 'clear';
}

/** 온보딩 답(하루 사용 분)보다 한 칸 낮은 사다리 값. 가장 낮은 칸 아래로는 안 내려감. */
export function recommendLimit(answerMin: number): number {
  const idx = LIMIT_LADDER.findIndex((v) => v >= answerMin);
  const at = idx === -1 ? LIMIT_LADDER.length - 1 : idx;
  return LIMIT_LADDER[Math.max(0, at - 1)];
}

/** 최근 7일 중 5일 이상 지켰고 쉬는 기간이 아니면 한 칸 낮추기 제안. */
export function suggestLower(kept: boolean[], limitMin: number, snoozedUntil?: Date, now = new Date()): number | null {
  if (snoozedUntil && now < snoozedUntil) return null;
  if (kept.slice(-7).filter(Boolean).length < 5) return null;
  const idx = LIMIT_LADDER.indexOf(limitMin as (typeof LIMIT_LADDER)[number]);
  return idx > 0 ? LIMIT_LADDER[idx - 1] : null;
}

/** 한계와 정확히 같으면 지킨 날. */
export function keptDay(usedMin: number, limitMin: number): boolean {
  return usedMin <= limitMin;
}

/** 확정된 날만 이어서 센다. 오늘(미확정)은 빼고 뒤에서부터. */
export function streak(confirmedKept: boolean[]): number {
  let n = 0;
  for (let i = confirmedKept.length - 1; i >= 0 && confirmedKept[i]; i--) n++;
  return n;
}

/** 가장 길게 이어서 지킨 날 수. */
export function bestRun(kept: boolean[]): number {
  let best = 0, n = 0;
  for (const k of kept) { n = k ? n + 1 : 0; best = Math.max(best, n); }
  return best;
}

export const PEEK_MINUTES = 15;
export const PEEKS_PER_DAY = 3;

export type BlockReason = 'peek' | 'schedule' | 'limit' | 'open';

/** 우선순위: 잠깐 열기 > 잠금 시간 > 하루 한계 > 열림. 공부 앱은 항상 열림. 한계 도달 뒤엔 잠깐 열기 불가. */
export function blockState(o: { isStudyApp: boolean; peeking: boolean; inSchedule: boolean; overLimit: boolean }): BlockReason {
  if (o.isStudyApp) return 'open';
  if (o.overLimit) return 'limit';
  if (o.peeking) return 'peek';
  if (o.inSchedule) return 'schedule';
  return 'open';
}

export function canPeek(peeksUsed: number, overLimit: boolean): boolean {
  return !overLimit && peeksUsed < PEEKS_PER_DAY;
}

// ── 개입(5-6) ──
export type Strictness = 'loose' | 'normal' | 'strict';
export type Trigger = 'afterLimit' | 'appHopping' | 'videoSkipping' | 'shortsReels' | 'webtoon';

export const THRESHOLDS: Record<Strictness, { hopsPerMin: number; videos10m: number; shortsMin: number }> = {
  loose: { hopsPerMin: 7, videos10m: 8, shortsMin: 5 },
  normal: { hopsPerMin: 5, videos10m: 6, shortsMin: 3 },
  strict: { hopsPerMin: 4, videos10m: 4, shortsMin: 2 },
};

export const COOLDOWN_MIN: Record<Trigger, number> = {
  afterLimit: 0,
  appHopping: 10,
  videoSkipping: 15,
  shortsReels: 15,
  webtoon: 20,
};

export const MAX_NUDGES_PER_DAY = 12;

export type WebtoonRule = { episodes: number; gapMin: number }; // 2~6화, 5·10·20분

/** 회차 시작 시각(분) 목록에서, 간격 gapMin 이내로 이어진 마지막 묶음 길이. */
export function webtoonRun(episodeStartsMin: number[], rule: WebtoonRule): number {
  if (episodeStartsMin.length === 0) return 0;
  let run = 1;
  for (let i = episodeStartsMin.length - 1; i > 0; i--) {
    if (episodeStartsMin[i] - episodeStartsMin[i - 1] <= rule.gapMin) run++;
    else break;
  }
  return run;
}

export function shouldNudgeWebtoon(starts: number[], rule: WebtoonRule): boolean {
  return webtoonRun(starts, rule) >= rule.episodes;
}

// ── 표시 ──
/** "1시간 40분", iOS 어림값이면 "약 1시간 30분"(15분 단위 내림). */
export function formatMinutes(min: number, approx = false): string {
  const m = approx ? Math.floor(min / 15) * 15 : Math.round(min);
  const h = Math.floor(m / 60);
  const r = m % 60;
  const body = h && r ? `${h}시간 ${r}분` : h ? `${h}시간` : `${r}분`;
  return approx ? `약 ${body}` : body;
}

// ── 오늘의 미션(5-7): 집중 ≥ 사용, 1:1 ──
export function missionDone(focusMin: number, usedMin: number): boolean {
  return focusMin >= usedMin;
}

const ORDER: MascotState[] = ['clear', 'wobbly', 'dizzy', 'reeling'];
export const RECOVER_EVERY_MIN = 25;

/** 5-5 단계에서 집중 25분마다 한 단계 회복, 미션 완료면 탱탱, 집중이 사용보다 길면 칭찬. 진행 중 집중이면 'focus'. */
export function mascotWithFocus(usedMin: number, limitMin: number, focusMin: number, focusing = false): MascotState {
  if (focusing) return 'focus';
  if (focusMin > usedMin) return 'praise';
  if (missionDone(focusMin, usedMin)) return 'clear';
  const base = ORDER.indexOf(mascotState(usedMin, limitMin));
  return ORDER[Math.max(0, base - Math.floor(focusMin / RECOVER_EVERY_MIN))];
}
