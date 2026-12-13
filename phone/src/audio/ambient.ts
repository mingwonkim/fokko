// 집중 소리 — 기존 Flutter Fokko(assets/sounds, docs/mobile/sounds.md)에서 가져온 16개.
// 집중하는 동안에만 반복 재생, 화면이 꺼져도 계속(iOS audio 백그라운드 모드, Android 미디어 재생 알림).
// 고른 소리·장면·볼륨은 기기 파일에 저장해 다음 집중에도 기억한다.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { AppState, Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

export const SCENES = ['숲', '밤', '바다', '일상'] as const;
export type Scene = (typeof SCENES)[number];

const SRC = {
  forest: require('../../assets/sounds/forest.m4a'),
  birds: require('../../assets/sounds/birds.m4a'),
  stream: require('../../assets/sounds/stream.m4a'),
  rain: require('../../assets/sounds/rain.m4a'),
  night: require('../../assets/sounds/night.m4a'),
  crickets: require('../../assets/sounds/crickets.m4a'),
  wind: require('../../assets/sounds/wind.m4a'),
  ocean: require('../../assets/sounds/ocean.m4a'),
  harbor: require('../../assets/sounds/harbor.m4a'),
  rocky: require('../../assets/sounds/rocky.m4a'),
  cafe: require('../../assets/sounds/cafe.m4a'),
  library: require('../../assets/sounds/library.m4a'),
  train: require('../../assets/sounds/train.m4a'),
  fire: require('../../assets/sounds/fire.m4a'),
  white: require('../../assets/sounds/white.m4a'),
  brown: require('../../assets/sounds/brown.m4a'),
} as const;
export type SoundId = keyof typeof SRC;

export const LABEL: Record<SoundId, string> = {
  forest: '숲 소리', birds: '새소리', stream: '시냇물', rain: '빗소리',
  night: '밤 소리', crickets: '풀벌레', wind: '바람',
  ocean: '파도 소리', harbor: '항구', rocky: '바위 해변',
  cafe: '카페', library: '도서관', train: '기차 안', fire: '모닥불',
  white: '백색소음', brown: '갈색소음',
};

/** 장면별 소리(첫 번째가 장면 기본) — 기존 앱과 같은 묶음. 백색·갈색은 모든 장면 공통. */
export const SCENE_SOUNDS: Record<Scene, SoundId[]> = {
  숲: ['forest', 'birds', 'stream', 'rain'],
  밤: ['night', 'crickets', 'wind'],
  바다: ['ocean', 'harbor', 'rocky'],
  일상: ['cafe', 'library', 'train', 'fire'],
};
export const NOISES: SoundId[] = ['white', 'brown'];

/** sound: 'scene' = 장면 기본 소리, 'off' = 끔 */
export type SoundPrefs = { scene: Scene; sound: SoundId | 'scene' | 'off'; volume: number };
const DEFAULTS: SoundPrefs = { scene: '숲', sound: 'scene', volume: 0.6 }; // 기존 앱 기본: 장면 소리 · 0.6

/** 지금 나와야 할 소리. 다른 장면의 소리를 골라 둔 채 장면을 바꾸면 장면 기본으로(기존 앱 규칙). */
export function resolveSound(p: SoundPrefs): SoundId | null {
  if (p.sound === 'off' || p.volume <= 0) return null;
  const list = SCENE_SOUNDS[p.scene];
  if (p.sound === 'scene') return list[0];
  const otherScene = SCENES.some((s) => s !== p.scene && SCENE_SOUNDS[s].includes(p.sound as SoundId));
  return otherScene ? list[0] : p.sound;
}

// ── 저장 ──
const file = Platform.OS === 'web' ? null : new File(Paths.document, 'sound.json');
function load(): SoundPrefs {
  try {
    if (file?.exists) return { ...DEFAULTS, ...JSON.parse(file.textSync()) };
  } catch {}
  return DEFAULTS;
}
let prefs = load();
const listeners = new Set<() => void>();
export function setSoundPrefs(patch: Partial<SoundPrefs>) {
  prefs = { ...prefs, ...patch };
  try { file?.writeSync(JSON.stringify(prefs)); } catch {}
  listeners.forEach((l) => l());
}
export function useSoundPrefs(): SoundPrefs {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => prefs, () => prefs); // 세 번째: 웹 정적 렌더용
}

// ── 재생 ── (화면을 닫아도 페이드가 끝나도록 화면 밖에 하나만 둔다)
let player: AudioPlayer | null = null;
let loaded: SoundId | null = null;
let fade: ReturnType<typeof setInterval> | null = null;
let want: { id: SoundId; volume: number } | null = null; // 지금 나와야 할 소리(멈췄으면 null)
const android = Platform.OS === 'android';

// 재생 전에 오디오 모드를 끝까지 맞춘다 — 모드가 늦게 붙으면 백그라운드 재생 허용이 빠져
// 화면이 꺼질 때 플레이어가 멈춘다. iOS: 다른 앱 음악과 섞어 듣기(기존 앱과 같음). Android: 화면이 꺼진 뒤
// 3분 넘게 이어가려면 잠금 화면 재생 알림(포그라운드 서비스)이 필요하고, 그 알림은 독점 모드에서만 붙는다(expo-audio 문서).
const modeReady: Promise<unknown> = Platform.OS === 'web' ? Promise.resolve()
  : setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: android ? 'doNotMix' : 'mixWithOthers' }).catch(() => {});

// 전화·알림 등으로 끊긴 뒤 시스템이 다시 틀어 주지 않은 경우: 앱으로 돌아오면 이어서 튼다
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (st) => {
    if (st === 'active' && want && player && !player.playing && !fade) start(want.id, want.volume);
  });
}

function stopFade() { if (fade) { clearInterval(fade); fade = null; } }

/** 집중 중 재생. 같은 소리면 볼륨만 맞춘다. id 가 null 이면 멈춤. */
export function playAmbient(id: SoundId | null, volume: number) {
  if (!id) return stopAmbient();
  stopFade();
  want = { id, volume };
  const w = want;
  modeReady.then(() => { if (want === w) start(id, volume); });
}

function start(id: SoundId, volume: number) {
  let changed = false;
  if (!player) {
    // 소리 파일이 한 바퀴 돌 때 세션이 잠깐 내려가면 화면이 꺼진 상태에선 다시 못 올린다 → 세션을 계속 붙잡는다
    player = createAudioPlayer(SRC[id], { keepAudioSessionActive: true });
    player.loop = true;
    loaded = id;
    changed = true;
  } else if (loaded !== id) {
    player.replace(SRC[id]);
    player.loop = true;
    loaded = id;
    changed = true; // replace 뒤엔 playing 이 아직 옛 값이라 믿지 않고 다시 재생(Android 에서 멈춘 채 남음)
  }
  player.volume = volume;
  if (!changed && player.playing) return;
  if (android) player.setActiveForLockScreen(true, { title: LABEL[id], artist: 'Fokko 집중 중' });
  player.play();
}

export function stopAmbient() {
  stopFade();
  want = null;
  if (!player) return;
  player.pause();
  if (android) player.setActiveForLockScreen(false);
}

/** 집중이 끝나면 천천히 줄인 뒤 멈춘다. */
export function fadeOutAmbient(ms = 3000) {
  stopFade();
  want = null;
  const p = player;
  if (!p || !p.playing) return;
  const from = p.volume, steps = 30;
  let i = 0;
  fade = setInterval(() => {
    i += 1;
    p.volume = from * (1 - i / steps);
    if (i >= steps) stopAmbient();
  }, ms / steps);
}
