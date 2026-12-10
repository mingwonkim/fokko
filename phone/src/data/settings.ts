// 잠금 설정(하루 한계·잠금 시간·잠근 앱·공부 앱). Android 에서는 네이티브 저장소가 단일 원본이고
// 접근성 서비스가 같은 값을 읽어 앱을 막는다. 네이티브가 없으면(웹·iOS) 메모리에만 둔다.
import { useSyncExternalStore } from 'react';
import { FokkoUsage } from '../../modules/fokko-usage';
import * as fake from '@/data/fake';
import { LOCKED_PACKAGES } from '@/data/usage';

export type LockSchedule = { id: string; name: string; startMin: number; endMin: number; days: number[]; on: boolean }; // days: 0=월 … 6=일

export type Settings = {
  limitMin: number;
  locked: string[]; // 패키지 이름
  study: string[];
  schedules: LockSchedule[];
  peekUntil: number; // 잠깐 열기 끝나는 시각(ms)
};

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

const DEFAULTS: Settings = {
  limitMin: fake.limitMin,
  locked: Object.values(LOCKED_PACKAGES).flat(),
  study: [],
  schedules: fake.schedules.map((s) => ({ id: s.id, name: s.name, startMin: toMin(s.start), endMin: toMin(s.end), days: s.days, on: s.on })),
  peekUntil: 0,
};

function load(): Settings {
  const raw = FokkoUsage?.getConfig();
  if (!raw) return DEFAULTS;
  try {
    const j = JSON.parse(raw);
    return { ...DEFAULTS, ...j.app } as Settings; // 화면용 원본은 app 에, 네이티브용 변환본은 최상위에
  } catch {
    return DEFAULTS;
  }
}

/** 네이티브 BlockStore 가 읽는 모양: 요일은 0=일(Calendar 기준) */
function toNative(s: Settings) {
  return {
    limitMin: s.limitMin,
    locked: s.locked,
    study: s.study,
    peekUntil: s.peekUntil,
    schedules: s.schedules.map((x) => ({ startMin: x.startMin, endMin: x.endMin, enabled: x.on, days: x.days.map((d) => (d + 1) % 7) })),
    app: s,
  };
}

let state: Settings = load();
const listeners = new Set<() => void>();
if (FokkoUsage && !FokkoUsage.getConfig()) FokkoUsage.setConfig(JSON.stringify(toNative(state))); // 첫 실행: 기본값 저장

export function updateSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  FokkoUsage?.setConfig(JSON.stringify(toNative(state)));
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}

export const fmtTime = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function accessibilityState(): 'on' | 'off' | 'none' {
  if (!FokkoUsage) return 'none';
  return FokkoUsage.isAccessibilityEnabled() ? 'on' : 'off';
}

export function openAccessibilitySettings() {
  FokkoUsage?.openAccessibilitySettings();
}
