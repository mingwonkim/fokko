// 동기부여 한마디 고르기·알림 계획. 묶음마다 하루에 한 문구씩 차례로 돌린다(상태 없음):
// 묶음이 7개 넘게 있으면 7일 안에 같은 문구가 다시 나오지 않고, 홈·화면·알림이 같은 날엔 같은 문구를 쓴다.
import { MOTIVATION, type MotivationGroup } from '../content/motivation.ts';

const DAY_MS = 86_400_000;

/** 달력 날짜 번호(지역 시간 기준, 하루에 1씩 증가) */
export function dayNumber(t: number): number {
  const d = new Date(t);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

export function lineOf(group: MotivationGroup, now = Date.now(), lines: readonly string[] = MOTIVATION[group]): string {
  return lines[dayNumber(now) % lines.length];
}

export type MotivNotif = { on: boolean; count: number; atMin: number }; // count 0~3, atMin 아침 알림 시각
export const NOTIF_MAX = 3;
const AFTERNOON_MIN = 16 * 60;

/** 하루 알림 칸: 1회 아침, 2회 + 오후(집중 전), 3회 + 밤(잠 지키기면 취침 1시간 전, 아니면 22시) */
export function notifSlots(count: number, atMin: number, nightMin: number): { group: MotivationGroup; min: number }[] {
  const all: { group: MotivationGroup; min: number }[] = [{ group: 'morning', min: atMin }, { group: 'beforeFocus', min: AFTERNOON_MIN }, { group: 'night', min: nightMin }];
  return all.slice(0, Math.max(0, Math.min(NOTIF_MAX, count)));
}

/** 앞으로 days일 동안 보낼 알림(지금 뒤의 것만). 문구는 그날의 lineOf 와 같다. */
export function planNotifications(n: MotivNotif, nightMin: number, now = Date.now(), days = 7): { at: number; line: string }[] {
  if (!n.on) return [];
  const out: { at: number; line: string }[] = [];
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  for (let i = 0; i < days; i++) {
    const day = new Date(d0); day.setDate(d0.getDate() + i);
    for (const s of notifSlots(n.count, n.atMin, nightMin)) {
      const at = day.getTime() + s.min * 60_000;
      if (at > now) out.push({ at, line: lineOf(s.group, at) });
    }
  }
  return out;
}
