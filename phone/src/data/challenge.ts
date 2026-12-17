// 챌린지 참여권: 기기 기록(집중·할 일·사용 시간)을 모아 도장·판정을 돌리고, 연속 기록을 Supabase 에 맡긴다.
// 규칙은 domain/challenge. 서버(supabase/migrations/*_challenge.sql)는 결제 ID 열쇠로 기록을 보관하고 서버 시각을 준다.
// 네트워크가 없어도 기기에서 그대로 돈다(다음에 켤 때 올림).
import { Platform } from 'react-native';
import { addDays, dayOf } from '@/domain/records';
import { baselineFrom, forceWeek, SHIELD_MAX, markSeen, missionsOn, newRun, noteScreen, settle, stamp, stampedOn, type ChallengeRun, type DayFacts } from '@/domain/challenge';
import { focusMinutesBetween, getSettings, setChallenge, type Settings } from '@/data/settings';
import { dailyScreens } from '@/data/usage';
import { consumeChallenge, ownedChallenge } from '@/data/purchases';

// 공개용(publishable) 키 — 앱에 들어가도 되는 값(Flutter 랭킹과 같은 프로젝트). 권한은 서버 함수가 판단한다.
const URL = 'https://bvnwdbbjkrjdqgqyidhp.supabase.co';
const KEY = 'sb_publishable_FpZ0R1WhUORMPvcB-L0JzQ_9EVDgMT9';

let skew = 0; // 서버 시각 − 기기 시각(시계를 돌려 판정을 앞당기지 못하게)
export const now = () => Date.now() + skew;

async function rpc<T>(fn: string, args: object): Promise<T | null> {
  try {
    const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    if (!r.ok) return null;
    const j = (await r.json()) as T & { now?: string };
    if (j?.now) skew = new Date(j.now).getTime() - Date.now();
    return j;
  } catch {
    return null;
  }
}

/** 서버에 있는 기록(없으면 run null). 연결 못 하면 null */
const fetchRun = (id: string) => rpc<{ now: string; run: ChallengeRun | null }>('challenge_get', { p_id: id });

let lastSent = '';
async function push(run: ChallengeRun) {
  if (run.id.startsWith('dev-') || run.id.startsWith('web-')) return; // 개발판 시험 기록은 서버에 안 올린다
  const json = JSON.stringify(run);
  if (json === lastSent) return;
  const r = await rpc<{ now: string; ok: boolean }>('challenge_save', { p_id: run.id, p_week: run.week, p_week_start: new Date(run.weekStart).toISOString(), p_status: run.status, p_best: run.best, p_state: run });
  if (r?.ok) lastSent = json;
}

/** 그날 기록(집중·끝까지 마친 집중·끝낸 할 일·사용 분) */
function factsOn(s: Settings, run: ChallengeRun, day: number, t: number): DayFacts {
  const to = addDays(day, 1);
  return {
    focusMin: Math.round(focusMinutesBetween(s, day, to, t)),
    fullFocus: s.focusLog.filter((x) => x.done !== false && x.start >= day && x.start < to).length,
    tasksDone: s.tasks.filter((x) => x.doneAt && x.doneAt >= day && x.doneAt < to).length,
    screenMin: run.screens[String(day)] ?? null,
    final: to <= t,
  };
}

/** 오늘 미션(화면용) */
export function todayMissions(s: Settings, run: ChallengeRun, t = now()) {
  const day = dayOf(t);
  return missionsOn(day, factsOn(s, run, day, t), { dailyMin: s.goals.dailyMin, limitMin: s.limitMin }, run.week, true);
}

/** 사용 분 기록 → 도장 → 지난 주 판정. 앱을 켤 때·앞으로 올 때·챌린지 화면에서 */
export function step(run: ChallengeRun, t = now()): ChallengeRun {
  const s = getSettings();
  let r = run;
  const screens = dailyScreens(14);
  screens.forEach((m, i) => { r = noteScreen(r, addDays(dayOf(t), i - 13), m); });
  if (r.status === 'active') {
    for (let d = r.weekStart; d <= dayOf(t); d = addDays(d, 1)) {
      if (r.stamped.includes(d)) continue;
      if (stampedOn(missionsOn(d, factsOn(s, r, d, t), { dailyMin: s.goals.dailyMin, limitMin: s.limitMin }, r.week, true))) r = stamp(r, d);
    }
  }
  return settle(r, t);
}

let busy = false;
/** 연속 기록 맞추기: 다시 설치했으면 스토어의 참여권으로 서버 기록을 찾고, 끝났으면 Android 참여권을 소모한다 */
export async function refreshChallenge() {
  if (busy) return;
  busy = true;
  try {
    let run = getSettings().challenge;
    if (!run || run.status === 'ended') {
      const id = await ownedChallenge();
      if (id && id !== run?.id) {
        const got = await fetchRun(id);
        if (got?.run) run = got.run;
        else if (got) run = newRun(id, platform(), baseline(), now()); // 결제는 됐는데 시작 기록을 못 남긴 경우
      }
    }
    if (!run) return;
    run = step(run);
    if (run.status === 'ended' && !run.consumed && (await consumeChallenge(run.id))) run = { ...run, consumed: true };
    setChallenge(run, now());
    void push(run);
  } finally {
    busy = false;
  }
}

const platform = (): ChallengeRun['platform'] => (Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web');
/** 참여 직전 7일(오늘 빼고) 하루 평균. 아이폰은 기록이 5일 안 되면 null(첫 주는 도장만) */
const baseline = () => baselineFrom(dailyScreens(8).slice(0, 7));

/** 참여권을 산 직후: 서버 시각으로 1주차를 연다(같은 결제 ID 기록이 있으면 그것) */
export async function startChallenge(id: string) {
  const got = await fetchRun(id);
  const run = got?.run ?? newRun(id, platform(), baseline(), now());
  setChallenge(step(run), now());
  void push(getSettings().challenge!);
}

/** 결과 화면을 봤다 */
export function seeResults() {
  const run = getSettings().challenge;
  if (run) setChallenge(markSeen(run), now());
}

// ── 개발판 시험 스위치(주인님 폰 — 플러스가 열린 개발판에서 참여·성공·실패·방어권을 바꿔 본다) ──
export const dev = {
  start: () => setChallenge(step(newRun(`dev-${Date.now().toString(36)}`, platform(), baseline(), now())), now()),
  stampToday: () => { const r = getSettings().challenge; if (r) setChallenge(stamp(r, now()), now()); },
  week: (ok: boolean) => { // 다음 주는 오늘부터 시작한 것으로(시험하기 쉽게)
    const r = getSettings().challenge;
    if (!r || r.status !== 'active') return;
    const n = forceWeek(r, ok);
    setChallenge(n.status === 'active' ? { ...n, weekStart: dayOf(now()) } : { ...n, endedAt: now() }, now());
  },
  shield: () => { const r = getSettings().challenge; if (r) setChallenge({ ...r, shield: (r.shield + 1) % (SHIELD_MAX + 1) }, now()); }, // 0↔1
  reset: () => setChallenge(null, now()),
};
