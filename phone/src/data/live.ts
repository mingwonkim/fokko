// 집중·몸 풀기 중 잠금 화면에 남은 시간 — iOS 는 Live Activity(잠금 화면 + 다이나믹 아일랜드), Android 는 줄어드는 시계 알림.
// 시계는 시스템이 줄여 주므로 시작·바뀔 때·끝날 때만 부른다.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { FokkoIosLive } from '../../modules/fokko-ios/live';
import { FokkoUsage } from '../../modules/fokko-usage';

export type LivePhase = 'focus' | 'warmup';
const HEAD: Record<LivePhase, string> = { focus: '집중 중', warmup: '몸 풀기' };

let asked = false;
export function showLive(phase: LivePhase, title: string, startedAt: number, endsAt: number) {
  if (FokkoIosLive) return FokkoIosLive.liveStart(phase, title, startedAt, endsAt);
  if (!FokkoUsage) return;
  // Android 13+ 은 알림 권한이 있어야 잠금 화면에 뜬다 — 첫 집중 때 한 번 묻는다
  if (!asked && Platform.OS === 'android') {
    asked = true;
    Notifications.getPermissionsAsync()
      .then((p) => (p.granted ? p : Notifications.requestPermissionsAsync()))
      .then((p) => { if (p.granted && Date.now() < endsAt) FokkoUsage!.focusNotice(HEAD[phase], title, endsAt); })
      .catch(() => {});
  }
  FokkoUsage.focusNotice(HEAD[phase], title, endsAt);
}

export function endLive() {
  FokkoIosLive?.liveEnd();
  FokkoUsage?.focusNoticeEnd();
}
