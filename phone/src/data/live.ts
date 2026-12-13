// 집중·몸 풀기·휴식 중 잠금 화면에 남은 시간 — iOS 는 Live Activity(잠금 화면 + 다이나믹 아일랜드), Android 는 줄어드는 시계 알림.
// 함께 끝나는 시각에 기기 알림 하나를 걸어 둔다(옛 Fokko '집중 완료' 알림). 시계는 시스템이 줄여 주므로 시작·바뀔 때·끝날 때만 부른다.
import { Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { FokkoIosLive } from '../../modules/fokko-ios/live';
import { FokkoUsage } from '../../modules/fokko-usage';

export type LivePhase = 'focus' | 'warmup' | 'rest';
const HEAD: Record<LivePhase, string> = { focus: '집중 중', warmup: '몸 풀기', rest: '휴식 중' };
const END: Record<LivePhase, { title: string; body: (task: string) => string }> = {
  focus: { title: '집중 끝', body: (t) => (t ? `"${t}" 끝! 잠깐 쉬어 가요.` : '잘했어요. 잠깐 쉬어 가요.') },
  warmup: { title: '몸 풀기 끝', body: () => '이제 집중을 시작해요.' },
  rest: { title: '휴식 끝', body: () => '다시 집중할 준비가 됐어요.' },
};
export const PHASE_END_ID = 'phase-end';
const CHANNEL = 'phase-end';
const native = Platform.OS !== 'web';

/** 알림 권한: 처음 한 번만 묻는다(거절하면 다시 묻지 않음 — 안내 카드로 설정을 연다) */
let asked: Promise<boolean> | null = null;
function ensurePermission(): Promise<boolean> {
  if (!native) return Promise.resolve(false);
  asked ??= Notifications.getPermissionsAsync()
    .then((p) => (p.granted || !p.canAskAgain ? p : Notifications.requestPermissionsAsync()))
    .then((p) => p.granted)
    .catch(() => false);
  return asked;
}

async function scheduleEnd(phase: LivePhase, task: string, endsAt: number) {
  if (!(await ensurePermission())) return;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: '집중·휴식 끝', importance: AndroidImportance.HIGH });
  await Notifications.cancelScheduledNotificationAsync(PHASE_END_ID).catch(() => {});
  if (endsAt <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: PHASE_END_ID,
    content: { title: END[phase].title, body: END[phase].body(task), sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: endsAt, channelId: CHANNEL },
  });
}

export function showLive(phase: LivePhase, title: string, startedAt: number, endsAt: number) {
  if (!native) return;
  scheduleEnd(phase, title, endsAt).catch(() => {});
  if (FokkoIosLive) return FokkoIosLive.liveStart(phase, title, startedAt, endsAt);
  // Android 13+ 은 알림 권한이 있어야 잠금 화면에 뜬다 — 권한을 받은 뒤 띄운다
  ensurePermission().then((ok) => { if (ok && Date.now() < endsAt) FokkoUsage?.focusNotice(HEAD[phase], title, endsAt); });
}

export function endLive() {
  if (!native) return;
  Notifications.cancelScheduledNotificationAsync(PHASE_END_ID).catch(() => {});
  FokkoIosLive?.liveEnd();
  FokkoUsage?.focusNoticeEnd();
}

/** 잠금 화면 남은 시간이 보이는지: iOS 는 설정의 '실시간 현황', Android 는 알림 권한. 모르면 true(안내하지 않음) */
export async function liveVisible(): Promise<boolean> {
  if (!native) return true;
  if (FokkoIosLive) return FokkoIosLive.liveEnabled();
  return (await Notifications.getPermissionsAsync()).granted;
}

export const openAppSettings = () => Linking.openSettings();
