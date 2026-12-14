// 아이폰 스크린 타임 연결(react-native-device-activity). 안드로이드 BlockStore·접근성 서비스가 하는 일을
// 감시 확장(앱이 꺼져 있어도 도는 DeviceActivityMonitor)에 미리 걸어 둔다. 계획은 domain/iosPlan.
import { Asset } from 'expo-asset';
import * as Notifications from 'expo-notifications';
import * as DA from 'react-native-device-activity';
import {
  eventName, IOS_NUDGE_EVERY, lockNow, scheduleActive, MAX_MONITORS, minInterval, nudgeSteps, planSchedules, reachedOn, thresholds, webtoonEvery, type Sched,
} from '@/domain/iosPlan';
import { iosNudgeCaps } from '@/domain/plus';

export const iosScreenTime = DA.isAvailable();

/** 고른 앱 묶음 id — 확장도 이 이름으로 찾는다 */
export const SEL = { locked: 'locked', study: 'study', measure: 'measure', shorts: 'shorts', webtoon: 'webtoon', focusAllow: 'focusAllow' } as const;
export type SelId = (typeof SEL)[keyof typeof SEL];

const CONFIG_KEY = 'fokko_config';
const ONCE_KEY = 'fokko_once'; // 이미 걸어 둔 집중·잠깐 열기 끝 시각 — 같으면 다시 걸지 않음(다시 걸면 15분 최소로 늘어남)
const NUDGE_KEY = 'fokko_pending_nudge'; // 단축어 동작(FokkoIntents.swift)이 남김
const HOP_KEY = 'fokko_hop'; // 단축어 동작이 읽는 빠른 전환 설정
const ICON = 'fokko-rabbit.png';

export function loadConfig(): string | null {
  if (!iosScreenTime) return null;
  try { return DA.userDefaultsGet<string>(CONFIG_KEY) ?? null; } catch { return null; }
}
export function saveConfig(json: string) {
  if (iosScreenTime) DA.userDefaultsSet(CONFIG_KEY, json);
}

export const isAuthorized = () => iosScreenTime && DA.getAuthorizationStatus() === DA.AuthorizationStatus.approved;
export async function requestAuth(): Promise<boolean> {
  if (!iosScreenTime) return false;
  try { await DA.requestAuthorization('individual'); } catch { /* 거부 */ }
  // 허용 창이 닫힌 직후엔 상태가 아직 옛값일 수 있어 잠깐 다시 읽는다(실기기: 허용했는데 다음으로 안 넘어감)
  for (let i = 0; i < 20 && !isAuthorized(); i++) await new Promise((r) => setTimeout(r, 250));
  // 잠금 화면에서 Fokko로 돌아올 때 알림을 쓴다(아래 shields)
  if (isAuthorized()) await Notifications.requestPermissionsAsync().catch(() => {});
  return isAuthorized();
}
/** 허용 상태가 바뀌면 알려 준다 */
export const onAuthChange = (cb: () => void) => { const sub = DA.onAuthorizationStatusChange(cb); return () => sub.remove(); };

const token = (id: SelId) => (iosScreenTime ? DA.getFamilyActivitySelectionId(id) ?? null : null);
export const hasSelection = (id: SelId) => !!token(id);

// ── 화면 시간(임계값 기록으로 어림) ──
const dayStart = (daysAgo: number) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - daysAgo).getTime(); };
function reached() {
  return DA.getEvents('daily')
    .filter((e) => e.callbackName === 'eventDidReachThreshold' && e.eventName)
    .map((e) => ({ name: e.eventName!, at: e.lastCalledAt.getTime() }));
}
/** 그날 화면 본 분(15~30분 단위). '모든 앱' 측정 범위가 없으면 null */
export function screenMinOn(daysAgo: number): number | null {
  if (!token(SEL.measure)) return null;
  const v = reachedOn(reached(), 't', dayStart(daysAgo));
  return v ?? (daysAgo === 0 ? 0 : null);
}

// ── 잠금 화면(시스템 shield) ──
const rgb = (hex: string) => ({ red: parseInt(hex.slice(1, 3), 16), green: parseInt(hex.slice(3, 5), 16), blue: parseInt(hex.slice(5, 7), 16) });
// 앱 테마(ui/tokens 라이트·톤 B)와 같게: 밝은 바탕 + 슬레이트 글자 + 연한 슬레이트 버튼. 흐림을 밝게 고정해야 시스템 다크 모드에서도 글자가 묻히지 않는다.
const SHIELD_COLORS = {
  backgroundBlurStyle: DA.UIBlurEffectStyle.systemThickMaterialLight,
  backgroundColor: rgb('#F2EEFB'), titleColor: rgb('#2E3850'), subtitleColor: rgb('#525B72'),
  // 파스텔(12/13): 잠금 = 연보라(pastel.lilac). 주 버튼은 보라 테두리색 면 + 진한 보라 글자
  primaryButtonBackgroundColor: rgb('#DCD3F3'), primaryButtonLabelColor: rgb('#5B4A9E'), secondaryButtonLabelColor: rgb('#525B72'),
};
let iconPath: string | undefined;

/** 토끼 그림을 App Group 폴더로 복사 — 잠금 화면 확장은 앱 번들을 못 읽는다 */
export async function prepareShieldIcon() {
  if (!iosScreenTime || iconPath) return;
  try {
    const a = Asset.fromModule(require('../../assets/shield/rabbit-worry-bust.png') /* 머리(귀 끝까지)를 연보라 원판에 넣어 얼굴이 크게 보이게 */);
    await a.downloadAsync();
    const dir = DA.getAppGroupFileDirectory();
    if (a.localUri && dir) { DA.copyFile(a.localUri, `${dir.replace(/\/$/, '')}/${ICON}`, true); iconPath = ICON; }
  } catch { /* 그림 없이 문구만 */ }
}

// 잠금 화면 확장은 공개 방법으로 다른 앱을 못 연다(openApp 은 아무 일도 안 하고 닫히기만 함, 실기기 12/13).
// 그래서 알림을 보내고, 그 알림을 누르면 Fokko가 열린다. 알림 권한이 없으면 두 번째 버튼을 아예 안 보인다.
const openFokko: DA.Action = { type: 'sendNotification', payload: { title: 'Fokko', body: '눌러서 Fokko 열기 · 할 일 하나 정하고 오자', identifier: 'fokko-open', interruptionLevel: 'active' } };
function shields(level: number, eps: number, notif: boolean) {
  const icon = iconPath ? { iconAppGroupRelativePath: iconPath } : { iconSystemName: 'hare.fill' };
  DA.updateShield(
    { ...SHIELD_COLORS, ...icon, title: '지금은 닫아 둘게', subtitle: '할 일 하나만 하고 오자.', primaryButtonLabel: '알겠어', ...(notif ? { secondaryButtonLabel: '알림으로 Fokko 열기' } : {}) },
    { primary: { behavior: 'close' }, secondary: { behavior: 'close', actions: [openFokko] } },
  );
  const keepGoing = { behavior: 'defer' as const, actions: [{ type: 'addCurrentToWhitelist' } as DA.Action] };
  DA.updateShieldWithId(
    { ...SHIELD_COLORS, ...icon, title: `벌써 ${IOS_NUDGE_EVERY.shorts[level]}분째야`, subtitle: '여기서 멈추자.', primaryButtonLabel: '그만할래', secondaryButtonLabel: '계속 볼래' },
    { primary: { behavior: 'close' }, secondary: keepGoing },
    'shorts',
  );
  DA.updateShieldWithId(
    { ...SHIELD_COLORS, ...icon, title: `웹툰 벌써 ${eps}화쯤 봤어`, subtitle: '다음 화는 도망 안 가.', primaryButtonLabel: '그만할래', secondaryButtonLabel: '계속 볼래' },
    { primary: { behavior: 'close' }, secondary: keepGoing },
    'webtoon',
  );
}

// ── 동기화 ──
export type IosLockInput = {
  limitMin: number;
  schedules: Sched[]; // 요일 0=일
  focusUntil: number;
  focusAll: boolean; // 집중 중 대부분 앱 잠금(공부 앱·집중 중 열어 둘 앱 빼고)
  peekUntil: number;
  nudges: { shortsReels: boolean; webtoon: boolean; appHopping: boolean; level: 0 | 1 | 2; webtoonEps: number; contentDailyMax: number }; // contentDailyMax: 무료 하루 횟수(0 = 플러스 무제한)
  hopsPerMin: number;
};

const sel = (id: SelId) => ({ activitySelectionId: id });
const hm = (min: number) => ({ hour: Math.floor(min / 60) % 24, minute: min % 60 });
const comp = (t: number) => { const d = new Date(t); return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds() }; };

function once(): { focus?: number; peek?: number } {
  try { return DA.userDefaultsGet<{ focus?: number; peek?: number }>(ONCE_KEY) ?? {}; } catch { return {}; }
}

let last = '';
let timer: ReturnType<typeof setTimeout> | undefined;
/** 설정이 바뀔 때마다 부른다. 같은 내용이면 건너뛰고, 잇따른 변경은 0.3초 모아서 한 번. */
export function syncLocks(c: IosLockInput) {
  if (!isAuthorized()) return;
  const key = JSON.stringify(c);
  if (key === last) return;
  last = key;
  clearTimeout(timer);
  timer = setTimeout(() => { apply(c).catch((e) => console.warn('[fokko] iOS 잠금 동기화 실패', e)); }, 300);
}
/** 고른 앱을 바꾼 뒤처럼 내용이 같아도 다시 걸어야 할 때 */
export function resyncLocks(c: IosLockInput) { last = ''; syncLocks(c); }

async function apply(c: IosLockInput) {
  const now = Date.now();
  await prepareShieldIcon();
  DA.userDefaultsSet(HOP_KEY, { on: c.nudges.appHopping, perMin: c.hopsPerMin });

  const plan = planSchedules(c.schedules);
  const focusing = c.focusUntil > now;
  const prev = once();
  const measure = token(SEL.measure);
  const used = measure ? reachedOn(reached(), 't', dayStart(0)) : null;
  const lock = lockNow({ schedules: c.schedules, limitMin: c.limitMin, usedMin: used, focusUntil: c.focusUntil, now });
  const peeking = c.peekUntil > now && !lock.limitReached; // 한계에 닿으면 잠깐 열기도 못 넘는다
  const keep = [...(focusing && prev.focus === c.focusUntil ? ['focus'] : []), ...(peeking && prev.peek === c.peekUntil ? ['peek'] : [])];
  const monitors = 1 + plan.monitors.length + plan.resets.length + (focusing ? 1 : 0) + (peeking ? 1 : 0);
  if (monitors > MAX_MONITORS) console.warn('[fokko] 감시 구간이 iOS 한도(20개)를 넘음', monitors);

  const stop = DA.getActivities().filter((a) => !keep.includes(a));
  if (stop.length) DA.stopMonitoring(stop);

  const hasLocked = !!token(SEL.locked);
  const hasStudy = !!token(SEL.study);
  const shorts = token(SEL.shorts);
  const webtoon = token(SEL.webtoon);
  const notif = await Notifications.getPermissionsAsync().then((p) => p.granted, () => false);
  shields(c.nudges.level, c.nudges.webtoonEps, notif);

  DA.resetBlocks('sync');
  if (hasLocked && lock.block) DA.blockSelection(sel(SEL.locked), 'sync');
  // 집중 중 대부분 잠금(주인님 12/15): 모든 앱·웹을 막고 예외 목록(공부 앱 + 집중 중 열어 둘 앱)만 연다. 끝·취소하면 바로 끈다.
  const focusAll = focusing && c.focusAll;
  if (focusAll) DA.enableBlockAllMode('focus');
  else DA.disableBlockAllMode('sync');

  const hold = (a: DA.Action[]) => (lock.holdEndsUntil ? a.map((x) => ({ ...x, neverTriggerBefore: new Date(lock.holdEndsUntil!) })) : a);
  const studyBack: DA.Action[] = hasStudy ? [{ type: 'addSelectionToWhitelist', familyActivitySelection: sel(SEL.study) } as DA.Action] : [];
  const block: DA.Action[] = hasLocked ? [{ type: 'blockSelection', familyActivitySelectionId: SEL.locked }] : [];
  const unblock: DA.Action[] = hasLocked ? [{ type: 'unblockSelection', familyActivitySelectionId: SEL.locked }] : [];

  // 하루 감시: 화면 시간 측정 겸 한계 잠금(공부 앱은 다시 예외로) + (A) 쇼츠·웹툰 앱 누적 시간
  const events: DA.DeviceActivityEvent[] = [];
  const limitBlock: DA.Action[] = [{ type: 'clearWhitelistAndUpdateBlock' }, ...studyBack, ...block];
  for (const m of measure ? thresholds(c.limitMin) : []) {
    const name = eventName('t', m);
    events.push({ eventName: name, familyActivitySelection: measure!, threshold: hm(m), includesPastActivity: true });
    DA.configureActions({ activityName: 'daily', callbackName: 'eventDidReachThreshold', eventName: name, actions: c.limitMin > 0 && m >= c.limitMin ? limitBlock : [] });
  }
  // 무료는 하루 3번(쇼츠·웹툰 합). 문턱은 'daily' 감시(자정 시작)라 자정에 다시 센다.
  const caps = iosNudgeCaps(c.nudges.shortsReels && !!shorts, c.nudges.webtoon && !!webtoon, c.nudges.contentDailyMax);
  const nudgeOn = (on: boolean, tok: string | null, prefix: 's' | 'w', id: SelId, every: number, cap: number) => {
    if (!on || !tok) return;
    for (const m of nudgeSteps(every).slice(0, cap)) {
      const name = eventName(prefix, m);
      // 앞서 '계속 볼래'로 풀어 둔 앱도 다음 간격에 다시 묻는다. 앱을 다시 걸면 그때부터 센다(지난 시간 안 셈).
      events.push({ eventName: name, familyActivitySelection: tok, threshold: hm(m), includesPastActivity: false });
      DA.configureActions({
        activityName: 'daily', callbackName: 'eventDidReachThreshold', eventName: name,
        actions: [{ type: 'removeSelectionFromWhitelist', familyActivitySelection: sel(id) } as DA.Action, { type: 'blockSelection', familyActivitySelectionId: id, shieldId: id } as DA.Action],
      });
    }
  };
  nudgeOn(c.nudges.shortsReels, shorts, 's', SEL.shorts, IOS_NUDGE_EVERY.shorts[c.nudges.level], caps.shorts);
  nudgeOn(c.nudges.webtoon, webtoon, 'w', SEL.webtoon, webtoonEvery(c.nudges.webtoonEps), caps.webtoon);
  const midnight: DA.Action[] = [
    ...(plan.dailyReset ? unblock : []),
    ...(shorts ? [{ type: 'unblockSelection', familyActivitySelectionId: SEL.shorts } as DA.Action] : []),
    ...(webtoon ? [{ type: 'unblockSelection', familyActivitySelectionId: SEL.webtoon } as DA.Action] : []),
  ];
  DA.configureActions({ activityName: 'daily', callbackName: 'intervalDidStart', actions: midnight });
  await DA.startMonitoring('daily', { intervalStart: { hour: 0, minute: 0 }, intervalEnd: { hour: 23, minute: 59 }, repeats: true }, events);

  if (hasLocked) {
    for (const m of plan.resets) {
      DA.configureActions({ activityName: m.name, callbackName: 'intervalDidStart', actions: unblock });
      await DA.startMonitoring(m.name, { intervalStart: m.start, intervalEnd: m.end, repeats: true }, []);
    }
    for (const m of plan.monitors) {
      DA.configureActions({ activityName: m.name, callbackName: 'intervalDidStart', actions: block });
      DA.configureActions({ activityName: m.name, callbackName: 'intervalDidEnd', actions: hold(unblock) });
      await DA.startMonitoring(m.name, { intervalStart: m.start, intervalEnd: m.end, repeats: true }, []);
    }
  }
  // 집중: 끝 시각에 푼다(앱이 꺼져 있어도). 전체 잠금은 늘 끄고 예외 목록을 공부 앱만으로 되돌린다.
  // 잠글 앱은 끝 시각이 잠금 시간 안이면 풀지 않고, 한계에 닿았으면 자정까지 미룬다.
  if (focusing && !keep.includes('focus') && (hasLocked || focusAll)) {
    const w = minInterval(now, c.focusUntil);
    const endAll: DA.Action[] = focusAll ? [{ type: 'disableBlockAllMode' } as DA.Action, { type: 'clearWhitelistAndUpdateBlock' }, ...studyBack] : [];
    const endLocked = hasLocked && !scheduleActive(c.schedules, new Date(c.focusUntil)) ? hold(unblock) : [];
    DA.configureActions({ activityName: 'focus', callbackName: 'intervalDidEnd', actions: [...endAll, ...endLocked] });
    await DA.startMonitoring('focus', { intervalStart: comp(w.start), intervalEnd: comp(w.end), repeats: false }, []);
  }

  // 예외 목록 = 공부 앱(늘) + 잠깐 열기 중이면 잠글 앱
  if (!keep.includes('peek')) {
    DA.clearWhitelist();
    if (hasStudy) DA.addSelectionToWhitelistAndUpdateBlock(sel(SEL.study), 'study');
  }
  if (focusAll && token(SEL.focusAllow)) DA.addSelectionToWhitelistAndUpdateBlock(sel(SEL.focusAllow), 'focus');
  if (peeking && hasLocked) {
    DA.addSelectionToWhitelistAndUpdateBlock(sel(SEL.locked), 'peek');
    if (!keep.includes('peek')) {
      DA.configureActions({ activityName: 'peek', callbackName: 'intervalDidEnd', actions: [{ type: 'clearWhitelistAndUpdateBlock' }, ...studyBack] });
      const w = minInterval(now, c.peekUntil);
      await DA.startMonitoring('peek', { intervalStart: comp(w.start), intervalEnd: comp(w.end), repeats: false }, []);
    }
  }
  DA.userDefaultsSet(ONCE_KEY, { focus: focusing ? c.focusUntil : undefined, peek: peeking ? c.peekUntil : undefined });
}

/** (B) 단축어 동작이 '빠른 앱 전환'으로 Fokko 를 앞에 불렀으면 그 내용(한 번 읽으면 지움) */
export function takePendingNudge(): { kind: 'appHopping'; app?: string; count?: number } | null {
  if (!iosScreenTime) return null;
  try {
    const v = DA.userDefaultsGet<{ kind?: string; app?: string; count?: number; at?: number }>(NUDGE_KEY);
    if (!v) return null;
    DA.userDefaultsRemove(NUDGE_KEY);
    if (v.kind !== 'appHopping' || !v.at || Date.now() - v.at * 1000 > 120_000) return null; // 2분 지난 건 버림
    return { kind: 'appHopping', app: v.app, count: v.count };
  } catch { return null; }
}
