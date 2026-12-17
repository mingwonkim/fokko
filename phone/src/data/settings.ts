// 잠금 설정(하루 한계·잠금 시간·잠근 앱·공부 앱). Android 에서는 네이티브 저장소가 단일 원본이고
// 접근성 서비스가 같은 값을 읽어 앱을 막는다. iOS 는 App Group 에 저장하고 바뀔 때마다 스크린 타임 감시를 다시 건다(data/screentime).
// 둘 다 없으면(웹) 메모리에만 둔다.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { FokkoUsage } from '../../modules/fokko-usage';
import * as fake from '@/data/fake';
import { settleGoal, sleepLockWindow, type WeeklyGoal } from '@/domain/habits';
import type { MotivNotif } from '@/domain/motivation';
import { iosScreenTime, loadConfig, resyncLocks, saveConfig, syncLocks, type SelId } from '@/data/screentime';
import { applyFreeLimits, type Plan, type PlusStatus } from '@/domain/plus';
import { FokkoSafari } from '../../modules/fokko-safari';
import { endLive, showLive } from '@/data/live';
import { challengePlus, type ChallengeRun } from '@/domain/challenge';
import { DEFAULT_GOALS, NEW_FREEZE, settleFreeze, type Freeze, type Goals, type Session } from '@/domain/records';

/** 잠글 앱 기본값. fake.lockedApps id 와 짝지음. */
export const LOCKED_PACKAGES: Record<string, string[]> = {
  yt: ['com.google.android.youtube'],
  ig: ['com.instagram.android'],
  wt: ['com.nhn.android.webtoon'],
  tt: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'],
};

export type LockSchedule = { id: string; name: string; startMin: number; endMin: number; days: number[]; on: boolean }; // days: 0=월 … 6=일

export type Nudges = { appHopping: boolean; videoSkipping: boolean; shortsReels: boolean; webtoon: boolean; level: 0 | 1 | 2; webtoonEps: number; webtoonGapMin: number };

/** 단계(느슨하게·보통·엄격하게)별 문턱 — 네이티브 NudgeDetector 와 같은 숫자 */
export const NUDGE_LEVELS = { hops: [7, 5, 4], videos: [8, 6, 4], shortsMin: [5, 3, 2] } as const;

export type Settings = {
  limitMin: number;
  locked: string[]; // 패키지 이름
  study: string[]; // 패키지 이름(네이티브 없으면 fake id)
  studyNames: Record<string, string>; // 공부 앱 표시 이름
  lockedNames: Record<string, string>; // 잠글 앱 표시 이름
  focusLockAll: boolean; // 집중하는 동안 대부분 앱 잠금(주인님 12/15, 무료). 끄면 잠글 앱만
  focusAllow: string[]; // 집중 중에도 열어 둘 앱(Android 패키지). iOS 는 시스템 고르기(SEL.focusAllow)
  focusAllowNames: Record<string, string>;
  onboarded: boolean;
  schedules: LockSchedule[];
  peekUntil: number; // 잠깐 열기 끝나는 시각(ms)
  nudges: Nudges;
  task: string; // 지금 할 일(홈에서 적음)
  focus: { startedAt: number; plannedMin: number; task: string; taskId?: string; tag?: string; firstAction?: string; ifThen?: string; trial?: boolean } | null; // 진행 중 집중
  focusLog: Session[]; // 끝난 집중(전부 — 지난 기간은 플러스로 본다)
  focusLen: number; // 집중 길이(10~180분, 5분 단위)
  rest: { startedAt: number; min: number } | null; // 진행 중 휴식
  restLen: number; // 휴식 길이(분)
  tasks: Task[]; // 할 일 목록
  tags: Tag[];
  tagId: string | null; // 다음 집중에 붙일 태그
  goals: Goals; // 하루·주 목표(분)
  freeze: Freeze; // 연속 집중 프리즈
  firstAction: string; // 첫 걸음 카드: 첫 행동 하나
  ifThen: string; // "폰을 집고 싶으면 → ○○"
  dnd: boolean; // 집중 중 알림 보류(권한 있을 때)
  sleep: Sleep; // 잠 지키기
  wakeLog: number[]; // '일어났어요' 누른 시각(최근 14일)
  goal: WeeklyGoal; // 주 N회 집중
  motivNotif: MotivNotif; // 하루 한마디 알림(기본 하루 1회 아침 8시, 켤 때 권한 요청)
  iosPicked: Partial<Record<SelId, number>>; // iOS 시스템 고르기 화면에서 고른 개수(앱 이름은 시스템만 앎)
  plus: boolean; // Fokko 플러스(지금 열려 있는지 = 스토어 구매 또는 챌린지 참여 중)
  plusPlan: Plan | null;
  storePlus: boolean; // 마지막으로 스토어에서 확인한 값(챌린지 빼고)
  storePlan: Plan | null;
  challenge: ChallengeRun | null; // 챌린지 참여권 연속 기록(서버 challenge_runs 에도 둠)
  devNoPlus: boolean; // 개발판 시험 스위치: 무료인 척(챌린지 결제 흐름 보기)
  memos: Memo[]; // 집중 중 떠오른 딴생각(최근 200개)
};

export type Memo = { at: number; text: string; task: string };
export type Task = { id: string; title: string; tag?: string; doneAt?: number; created: number };
export type Tag = { id: string; name: string };

export type Sleep = { on: boolean; bedMin: number; wakeMin: number };

/** 항상 열려야 해서 잠글 수 없는 앱(전화·문자·연락처·긴급·설정·홈·시계·Fokko). 네이티브가 기기 기본 앱으로 계산. */
export const ESSENTIAL: Set<string> = new Set(FokkoUsage?.getEssentialPackages() ?? []);

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

const DEFAULTS: Settings = {
  limitMin: fake.limitMin,
  locked: FokkoUsage ? Object.values(LOCKED_PACKAGES).flat() : fake.lockedApps.map((a) => a.id),
  lockedNames: Object.fromEntries(fake.lockedApps.flatMap((a) => [[a.id, a.name], ...(LOCKED_PACKAGES[a.id] ?? []).map((p) => [p, a.name])])),
  onboarded: false,
  focusLockAll: true,
  focusAllow: [],
  focusAllowNames: {},
  study: FokkoUsage ? [] : fake.studyAppIds,
  studyNames: FokkoUsage ? {} : Object.fromEntries(fake.allApps.map((a) => [a.id, a.name])),
  schedules: fake.schedules.map((s) => ({ id: s.id, name: s.name, startMin: toMin(s.start), endMin: toMin(s.end), days: s.days, on: s.on })),
  peekUntil: 0,
  nudges: { appHopping: false, videoSkipping: false, shortsReels: false, webtoon: false, level: 1, webtoonEps: 3, webtoonGapMin: 10 },
  task: fake.nowTask,
  focus: null,
  focusLog: [],
  focusLen: 25,
  firstAction: '',
  ifThen: '',
  dnd: true,
  sleep: { on: false, bedMin: 23 * 60 + 30, wakeMin: 7 * 60 },
  wakeLog: [],
  goal: { target: 3, week: 0, lowered: false },
  motivNotif: { on: false, count: 1, atMin: 8 * 60 },
  iosPicked: {},
  plus: false,
  plusPlan: null,
  storePlus: false,
  storePlan: null,
  challenge: null,
  devNoPlus: false,
  memos: [],
  rest: null,
  restLen: 5,
  tasks: [],
  tags: [],
  tagId: null,
  goals: DEFAULT_GOALS,
  freeze: NEW_FREEZE,
};

function load(): Settings {
  const raw = FokkoUsage ? FokkoUsage.getConfig() : loadConfig();
  if (!raw) return DEFAULTS;
  try {
    const j = JSON.parse(raw);
    const s = { ...DEFAULTS, ...j.app } as Settings;
    if (j.app && j.app.storePlus === undefined && s.plusPlan !== 'challenge') { s.storePlus = s.plus; s.storePlan = s.plusPlan; } // 예전 파일: 플러스는 스토어 값이었다
    return { ...s, locked: s.locked.filter((p) => !ESSENTIAL.has(p)) }; // 예전에 저장된 필수 앱은 뺀다(네이티브도 무시) // 화면용 원본은 app 에, 네이티브용 변환본은 최상위에
  } catch {
    return DEFAULTS;
  }
}

/** 네이티브 BlockStore 가 읽는 모양: 요일은 0=일(Calendar 기준) */
function toNative(s: Settings) {
  const free = applyFreeLimits(s, s.plus); // 무료면 잠금 3개·쇼츠/웹툰 말리기 하루 3번. 화면용 원본(app)은 그대로
  return {
    limitMin: s.limitMin,
    locked: free.locked,
    study: s.study,
    peekUntil: s.peekUntil,
    nudges: free.nudges,
    focusUntil: s.focus ? s.focus.startedAt + s.focus.plannedMin * 60_000 : 0,
    focusAll: s.focusLockAll,
    focusAllow: s.focusAllow,
    schedules: s.schedules.map((x) => ({ startMin: x.startMin, endMin: x.endMin, enabled: x.on, days: x.days.map((d) => (d + 1) % 7) })),
    app: s,
  };
}

let state: Settings = load();
state = { ...state, goal: settleGoal(state.goal, state.focusLog) };
const listeners = new Set<() => void>();
if (FokkoUsage && !FokkoUsage.getConfig()) FokkoUsage.setConfig(JSON.stringify(toNative(state))); // 첫 실행: 기본값 저장

/** iOS 감시 확장에 걸 값 */
function iosInput(s: Settings) {
  const n = toNative(s);
  return {
    limitMin: n.limitMin, schedules: n.schedules, focusUntil: n.focusUntil, focusAll: n.focusAll, peekUntil: n.peekUntil,
    nudges: { shortsReels: n.nudges.shortsReels, webtoon: n.nudges.webtoon, appHopping: n.nudges.appHopping, level: n.nudges.level, webtoonEps: n.nudges.webtoonEps, contentDailyMax: n.nudges.contentDailyMax },
    hopsPerMin: NUDGE_LEVELS.hops[s.nudges.level],
  };
}

export function updateSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  const json = JSON.stringify(toNative(state));
  if (FokkoUsage) FokkoUsage.setConfig(json);
  else if (iosScreenTime) { saveConfig(json); syncLocks(iosInput(state)); }
  listeners.forEach((l) => l());
}

/** iOS: 앱이 앞으로 올 때·고른 앱을 바꾼 뒤 감시를 다시 건다 */
export function syncIosLocks(force = false) {
  if (!iosScreenTime) return;
  (force ? resyncLocks : syncLocks)(iosInput(state));
}

/** 스토어 구매와 챌린지 참여를 합쳐 지금 플러스를 정하고 네이티브·Safari 확장에 알린다 */
function applyPlus(patch: Partial<Settings>, now = Date.now()) {
  const s = { ...state, ...patch };
  const ch = !s.storePlus && challengePlus(s.challenge, now);
  const plus = s.storePlus || ch;
  const plusPlan = s.storePlus ? s.storePlan : ch ? 'challenge' : null;
  FokkoSafari?.setPlus(plus);
  updateSettings({ ...patch, plus, plusPlan });
}

/** 스토어에서 확인한 플러스 상태를 저장한다. 확인 못 했으면(null) 그대로 둔다 */
export function setPlus(st: PlusStatus | null) {
  if (!st) return;
  if (st.plus !== state.storePlus || st.plan !== state.storePlan || state.plusPlan === 'challenge') applyPlus({ storePlus: st.plus, storePlan: st.plan });
}

/** 챌린지 연속 기록을 저장하고 플러스를 다시 정한다(같으면 아무것도 안 함) */
export function setChallenge(run: ChallengeRun | null, now = Date.now()) {
  if (run === state.challenge && challengePlus(run, now) === (state.plusPlan === 'challenge')) return;
  applyPlus({ challenge: run }, now);
}

export function useSettings(): Settings {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => state); // 세 번째: 웹 정적 렌더용
}

export const fmtTime = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** on: 켜져 돌고 있음 · off: 꺼짐 · stalled: 켜져 있는데 서비스가 1분 넘게 안 돎(앱 업데이트 뒤 다시 안 붙는 경우) · none: Android 아님 */
export function accessibilityState(now = Date.now()): 'on' | 'off' | 'stalled' | 'none' {
  if (!FokkoUsage) return 'none';
  if (!FokkoUsage.isAccessibilityEnabled()) return 'off';
  return now - FokkoUsage.getServiceBeat() > 60_000 ? 'stalled' : 'on';
}

/** 접근성 서비스 상태. 설정에서 돌아올 때마다 다시 본다. */
export function useAccessibilityState() {
  const [a11y, setA11y] = useState(() => accessibilityState());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') setA11y(accessibilityState()); });
    const t = setInterval(() => setA11y(accessibilityState()), 30_000);
    return () => { sub.remove(); clearInterval(t); };
  }, []);
  return a11y;
}

export function openAccessibilitySettings() {
  FokkoUsage?.openAccessibilitySettings();
}

// ── 집중 타이머 ──
const DAY_MS = 86_400_000;

export function startFocus(plannedMin: number, task: string, now = Date.now(), extra: { trial?: boolean; taskId?: string } = {}) {
  const tag = (extra.taskId ? state.tasks.find((t) => t.id === extra.taskId)?.tag : undefined) ?? state.tagId ?? undefined;
  updateSettings({ rest: null, focus: { startedAt: now, plannedMin, task, firstAction: state.firstAction, ifThen: state.ifThen, ...(tag ? { tag } : {}), ...extra } });
  holdNotifications(true);
  syncLive();
}

/** 시작 10초 안: 기록 없이 없던 일로(옛 규칙) */
export function cancelFocus() {
  if (!state.focus) return;
  updateSettings({ focus: null });
  holdNotifications(false);
  endLive();
}

/** 잠금 화면 남은 시간·끝 알림을 지금 집중·휴식에 맞춘다(없거나 끝났으면 내림) */
function syncLive(now = Date.now()) {
  const f = state.focus, r = state.rest;
  const endsAt = f ? f.startedAt + f.plannedMin * 60_000 : 0;
  const restEnds = r ? r.startedAt + r.min * 60_000 : 0;
  if (f && endsAt > now) showLive('focus', f.task, f.startedAt, endsAt);
  else if (r && restEnds > now) showLive('rest', '', r.startedAt, restEnds);
  else endLive();
}

// ── 휴식(옛 Fokko: 집중을 끝낸 뒤 고르면 시작) ──
export function startRest(min = state.restLen, now = Date.now()) {
  updateSettings({ rest: { startedAt: now, min }, restLen: min });
  syncLive(now);
}
export function endRest() {
  if (!state.rest) return;
  updateSettings({ rest: null });
  endLive();
}
syncLive(); // 앱이 꺼진 사이 남은 표시 정리·진행 중이면 다시 띄움

/** '딱 5분만' 뒤 계속: 처음부터 세어 집중 길이까지 늘린다 */
export function extendFocus(plannedMin: number) {
  if (!state.focus) return;
  updateSettings({ focus: { ...state.focus, plannedMin, trial: false } });
  holdNotifications(true);
  syncLive();
}

// ── 알림 보류(안드로이드 방해 금지 권한이 있을 때만) ──
export const canHoldNotifications = () => !!FokkoUsage?.hasDndAccess();
export const openHoldSettings = () => FokkoUsage?.openDndAccessSettings();
function holdNotifications(on: boolean) {
  if (!FokkoUsage) return;
  if (on && !(state.dnd && FokkoUsage.hasDndAccess())) return;
  FokkoUsage.setFocusDnd(on);
}

// ── 잠 지키기: 잠금 시간 'sleep' 하나를 취침 60분 전~기상으로 맞춰 둔다(잠금 기능 재사용) ──
export const SLEEP_ID = 'sleep';
export function updateSleep(patch: Partial<Sleep>) {
  const sleep = { ...state.sleep, ...patch };
  const old = state.schedules.find((x) => x.id === SLEEP_ID);
  const sched: LockSchedule = { id: SLEEP_ID, name: '잠 준비', ...sleepLockWindow(sleep.bedMin, sleep.wakeMin), days: old?.days ?? [0, 1, 2, 3, 4, 5, 6], on: sleep.on };
  updateSettings({ sleep, schedules: [sched, ...state.schedules.filter((x) => x.id !== SLEEP_ID)] });
}

export function logWake(now = Date.now()) {
  updateSettings({ wakeLog: [...state.wakeLog.filter((t) => t > now - 14 * DAY_MS), now] });
}

export function setGoalTarget(target: number) {
  updateSettings({ goal: { ...state.goal, target, lowered: false } });
}

/** 앱이 켜진 채 주가 바뀌었을 때(기록 탭 열 때) 다시 맞춘다 */
export function settleWeeklyGoal(now = Date.now()) {
  const goal = settleGoal(state.goal, state.focusLog, now);
  if (goal !== state.goal) updateSettings({ goal });
}

/** 끝내기(다 채웠든 중간에 그만뒀든). 실제로 한 만큼만 기록. */
export function endFocus(now = Date.now()) {
  const f = state.focus;
  if (!f) return;
  const planned = f.startedAt + f.plannedMin * 60_000;
  const end = Math.min(now, planned);
  const entry: Session = { start: f.startedAt, end, done: end >= planned, ...(f.task ? { task: f.task } : {}), ...(f.tag ? { tag: f.tag } : {}) };
  const log = [...state.focusLog, entry].slice(-5000); // 지난 기록 전체(하루 몇 번이면 수년치)
  const focusLog = end - f.startedAt >= 60_000 ? log : state.focusLog;
  updateSettings({ focus: null, focusLog, freeze: settleFreeze(state.freeze, focusLog, state.goals, now) });
  holdNotifications(false);
  endLive();
}

/** 집중 구간들(진행 중 포함)을 하루 [from,to) 로 잘라 분으로 더한다. */
export function focusMinutesBetween(s: Settings, from: number, to: number, now = Date.now()): number {
  const all = [...s.focusLog, ...(s.focus ? [{ start: s.focus.startedAt, end: Math.min(now, s.focus.startedAt + s.focus.plannedMin * 60_000) }] : [])];
  return all.reduce((sum, x) => sum + Math.max(0, Math.min(to, x.end) - Math.max(from, x.start)), 0) / 60_000;
}

/** 오늘 집중 구간(ms) — 네이티브가 그 안에서 Fokko 가 앞에 있던 시간을 잰다. */
/** 오늘 집중한 분(반올림) */
export function focusMinutesTodayOf(s: Settings, now = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return Math.round(focusMinutesBetween(s, d.getTime(), now, now));
}

export function focusRangesToday(s: Settings, now = Date.now()): [number, number][] {
  const from = new Date(now); from.setHours(0, 0, 0, 0);
  const all = [...s.focusLog, ...(s.focus ? [{ start: s.focus.startedAt, end: Math.min(now, s.focus.startedAt + s.focus.plannedMin * 60_000) }] : [])];
  return all.filter((x) => x.end > from.getTime()).map((x) => [Math.max(from.getTime(), x.start), x.end]);
}

/** 프리즈: 빠진 날 메우기·주 목표 채운 주에 받기. 앱을 켤 때·기록 탭을 열 때 */
export function settleStreak(now = Date.now()) {
  const freeze = settleFreeze(state.freeze, state.focusLog, state.goals, now);
  if (freeze !== state.freeze) updateSettings({ freeze });
}

export function setGoals(patch: Partial<Goals>) {
  updateSettings({ goals: { ...state.goals, ...patch } });
}

// ── 할 일·태그(옛 Fokko 할 일 탭) ──
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export function addTask(title: string, tag = state.tagId ?? undefined) {
  const t = title.trim();
  if (!t) return;
  updateSettings({ tasks: [...state.tasks, { id: newId(), title: t, created: Date.now(), ...(tag ? { tag } : {}) }] });
}
export function updateTask(id: string, patch: Partial<Omit<Task, 'id'>>) {
  updateSettings({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
}
export const toggleTask = (id: string) => updateTask(id, { doneAt: state.tasks.find((t) => t.id === id)?.doneAt ? undefined : Date.now() });
export function deleteTask(id: string) {
  updateSettings({ tasks: state.tasks.filter((t) => t.id !== id) });
}
/** 지금 할 일로 고르기(집중 준비·홈에 이 제목이 들어간다) */
export function pickTask(id: string) {
  const t = state.tasks.find((x) => x.id === id);
  if (t) updateSettings({ task: t.title, tagId: t.tag ?? null });
}
export function addTag(name: string) {
  const n = name.trim();
  if (!n) return;
  updateSettings({ tags: [...state.tags, { id: newId(), name: n }] });
}
export function renameTag(id: string, name: string) {
  if (name.trim()) updateSettings({ tags: state.tags.map((t) => (t.id === id ? { ...t, name: name.trim() } : t)) });
}
/** 태그 지우기: 할 일에서는 떼고, 지난 기록은 그대로 둔다('지운 태그'로 묶임) */
export function deleteTag(id: string) {
  updateSettings({
    tags: state.tags.filter((t) => t.id !== id),
    tasks: state.tasks.map((t) => (t.tag === id ? { ...t, tag: undefined } : t)),
    tagId: state.tagId === id ? null : state.tagId,
  });
}
/** 메모를 할 일로 올리기 */
export function promoteMemo(at: number) {
  const m = state.memos.find((x) => x.at === at);
  if (!m) return;
  updateSettings({ tasks: [...state.tasks, { id: newId(), title: m.text, created: Date.now() }], memos: state.memos.filter((x) => x.at !== at) });
}

// ── 딴생각 메모: 집중 중 떠오른 생각을 적어 두고 다시 집중(옛 Fokko '딴생각 메모') ──
export function addMemo(text: string, now = Date.now()) {
  const t = text.trim();
  if (!t) return;
  updateSettings({ memos: [...state.memos, { at: now, text: t, task: state.focus?.task ?? '' }].slice(-200) });
}

export function deleteMemo(at: number) {
  updateSettings({ memos: state.memos.filter((m) => m.at !== at) });
}

export function getSettings(): Settings {
  return state;
}
