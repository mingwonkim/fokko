// 하루 한마디 알림. 켤 때만 알림 권한을 묻고, 앞으로 7일치를 날짜 알림으로 미리 걸어 둔다(문구가 날마다 달라서).
// 앱이 켜질 때·설정이 바뀔 때 다시 건다. 웹에서는 아무것도 안 한다.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { planNotifications } from '@/domain/motivation';
import { sleepLockWindow } from '@/domain/habits';
import { getSettings, updateSettings } from '@/data/settings';
import type { MotivNotif } from '@/domain/motivation';
import { PHASE_END_ID } from '@/data/live';
import { notices } from '@/domain/challenge';

const CHANNEL = 'motivation';
const native = Platform.OS !== 'web';

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** 챌린지 참여 때: 판정 알림을 받으려면 권한이 필요하다(거절해도 참여는 된다) */
export async function askNotifPermission() {
  if (!native) return;
  const cur = await Notifications.getPermissionsAsync();
  if (!cur.granted && cur.canAskAgain) await Notifications.requestPermissionsAsync();
}

/** 켜기: 권한을 묻고, 거절하면 켜지 않는다(false). */
export async function setMotivNotif(patch: Partial<MotivNotif>): Promise<boolean> {
  const next = { ...getSettings().motivNotif, ...patch };
  if (patch.on && native) {
    const cur = await Notifications.getPermissionsAsync();
    const ok = cur.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!ok) return false;
  }
  updateSettings({ motivNotif: next });
  await rescheduleMotivation();
  return true;
}

// 설정을 빠르게 여러 번 바꾸면 지우기·걸기가 겹쳐 옛 알림이 남는다 → 한 번에 하나씩 차례로.
let queue: Promise<void> = Promise.resolve();
export function rescheduleMotivation(now = Date.now()): Promise<void> {
  queue = queue.then(() => reschedule(now)).catch(() => {});
  return queue;
}

async function reschedule(now: number) {
  if (!native) return;
  const s = getSettings();
  // 집중·휴식 끝 알림(data/live, identifier 'phase-end')은 남기고 하루 한마디만 지운다
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
    if (n.identifier !== PHASE_END_ID) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  // 챌린지: 마지막 날 아침(도장 모자랄 때)·판정 다음 날 아침
  const ch = notices(s.challenge, now);
  if (ch.length && Platform.OS === 'android') await Notifications.setNotificationChannelAsync('challenge', { name: '챌린지', importance: AndroidImportance.DEFAULT });
  for (const n of ch) {
    await Notifications.scheduleNotificationAsync({ identifier: n.id, content: { title: 'Fokko 챌린지', body: n.body, data: { url: '/challenge' } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: 'challenge' } });
  }
  if (!s.motivNotif.on) return;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: '하루 한마디', importance: AndroidImportance.DEFAULT });
  const nightMin = s.sleep.on ? sleepLockWindow(s.sleep.bedMin, s.sleep.wakeMin).startMin : 22 * 60;
  for (const p of planNotifications(s.motivNotif, nightMin, now)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Fokko', body: p.line },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL },
    });
  }
}
