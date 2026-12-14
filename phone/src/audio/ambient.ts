// 집중 소리 — 기존 Flutter Fokko(assets/sounds, docs/mobile/sounds.md)에서 가져온 16개.
// 집중하는 동안에만 반복 재생, 화면이 꺼져도 계속(iOS audio 백그라운드 모드, Android 미디어 재생 알림).
// 고른 소리·장면·볼륨은 기기 파일에 저장해 다음 집중에도 기억한다.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { AppState, Platform } from 'react-native';
import { useSyncExternalStore } from 'react';
import { FokkoIosLive } from '../../modules/fokko-ios/live';
import { FokkoUsage } from '../../modules/fokko-usage';
import Constants from 'expo-constants';
import { devPlus } from '@/domain/plus';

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

// ── 개발판 소리 기록 ── 화면을 끈 뒤 소리가 멈추는지 실기기에서 확인하려고(docs/v4/parity/background-audio.md).
// Documents/audio-log.txt 에 앱 상태·재생 상태 변화와 15초마다 맥박을 적는다. 출시판은 적지 않는다.
const logFile = Platform.OS !== 'web' && devPlus(Platform.OS === 'ios' ? Constants.expoConfig?.ios?.bundleIdentifier : Constants.expoConfig?.android?.package)
  ? new File(Paths.document, 'audio-log.txt') : null;
// 앱을 다시 켜도 지난 기록을 잇는다(전에는 켤 때마다 빈 파일로 덮어써 시험 기록이 사라질 수 있었다)
const logLines: string[] = (() => { try { return logFile?.exists ? logFile.textSync().split('\n').filter(Boolean) : []; } catch { return []; } })();
if (logFile) { FokkoIosLive?.audioLogStart?.(); setTimeout(() => alog('launch'), 0); } // 네이티브: 세션 끊김·경로 변경을 audio-native-log.txt 에 바로 적음
function alog(msg: string) {
  if (!logFile) return;
  logLines.push(`${new Date().toISOString()} ${msg}`);
  if (logLines.length > 600) logLines.splice(0, logLines.length - 600);
  try { logFile.writeSync(logLines.join('\n')); } catch {}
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
    alog(`app ${st} want=${want?.id ?? '-'} playing=${player?.playing ?? '-'}`);
    if (st === 'active' && want && player && !player.playing && !fade) start(want.id, want.volume);
  });
}

function stopFade() { if (fade) { clearInterval(fade); fade = null; } }

// ── 이어폰이 빠지면(옛 Fokko 와 같음): 시스템이 재생을 멈추는데, 그대로 두면 화면이 꺼진 채 앱도 잠들어
// 이어폰을 다시 껴도 안 돌아온다. 그래서 무음으로 계속 틀어 두고, 이어폰이 다시 잡히면 원래 볼륨으로 살린다.
// 스피커로 크게 나오지 않게 무음이 먼저다. 사용자가 소리·볼륨을 다시 고르면 풀린다.
const outputs = FokkoIosLive ?? FokkoUsage; // headphones() 가 있는 네이티브 모듈(웹은 null)
let phonesOn = false; // 마지막으로 본 이어폰 상태
let muted = false;
let watch: ReturnType<typeof setInterval> | null = null;
function watchPhones(on: boolean) {
  if (!on || !outputs) { if (watch) clearInterval(watch); watch = null; return; }
  phonesOn = outputs.headphones();
  let beat = 0;
  watch ??= setInterval(() => {
    if (++beat % 8 === 0) alog(`beat playing=${player?.playing} t=${player?.currentTime.toFixed(1)} app=${AppState.currentState} phones=${phonesOn}`);
    const now = outputs.headphones();
    if (muted && now && want && player) { muted = false; player.volume = want.volume; if (!player.playing) player.play(); }
    phonesOn = now;
    resume('watch');
  }, 2000);
}

// 시스템이 멈춘 소리는 옛 Fokko 처럼 늘 다시 튼다. expo-audio 는 끊김(전화·Siri·에어팟 알림 읽기)이 끝나도
// iOS 가 '다시 틀어도 됨'을 줄 때만 다시 틀고, 에어팟 경로가 잠깐 끊겼다 붙어도 멈춘 채 둔다 → 화면이 꺼져 있으면
// 앱이 잠들어 그대로 조용해진다. 끊김 중에는 건드리지 않는다. 이어폰이 빠졌으면 무음으로 계속(위와 같음).
function resume(why: string) {
  if (!want || !player || fade || player.playing || FokkoIosLive?.audioInterrupted?.()) return;
  const unplugged = phonesOn && !outputs?.headphones();
  if (android && !unplugged) return; // Android 는 잠금 화면 알림의 일시정지 단추를 존중(이어폰 빠짐만 무음으로 이어감)
  if (unplugged) { muted = true; phonesOn = false; player.volume = 0; }
  alog(`resume ${why} muted=${muted}`);
  player.play();
}
FokkoIosLive?.addListener?.('audioInterruptionEnded', () => resume('interruptionEnded'));
let lastPlaying: boolean | null = null;
function onStatus(playing: boolean) {
  if (playing !== lastPlaying) { lastPlaying = playing; alog(`status playing=${playing} want=${want?.id ?? '-'} vol=${player?.volume.toFixed(2)} muted=${muted}`); }
  if (!playing) resume('status');
}

/** 집중 중 재생. 같은 소리면 볼륨만 맞춘다. id 가 null 이면 멈춤. */
export function playAmbient(id: SoundId | null, volume: number) {
  alog(`playAmbient ${id} ${volume}`);
  if (!id) return stopAmbient();
  stopFade();
  want = { id, volume };
  muted = false;
  const w = want;
  modeReady.then(() => { if (want === w) start(id, volume); });
}

function start(id: SoundId, volume: number) {
  let changed = false;
  if (!player) {
    // 소리 파일이 한 바퀴 돌 때 세션이 잠깐 내려가면 화면이 꺼진 상태에선 다시 못 올린다 → 세션을 계속 붙잡는다
    player = createAudioPlayer(SRC[id], { keepAudioSessionActive: true });
    player.addListener('playbackStatusUpdate', (st) => onStatus(st.playing));
    player.loop = true;
    loaded = id;
    changed = true;
  } else if (loaded !== id) {
    player.replace(SRC[id]);
    player.loop = true;
    loaded = id;
    changed = true; // replace 뒤엔 playing 이 아직 옛 값이라 믿지 않고 다시 재생(Android 에서 멈춘 채 남음)
  }
  player.volume = muted ? 0 : volume;
  watchPhones(true);
  if (!changed && player.playing) return;
  if (android) player.setActiveForLockScreen(true, { title: LABEL[id], artist: 'Fokko 집중 중' });
  player.play();
}

export function stopAmbient() {
  alog('stopAmbient');
  stopFade();
  want = null;
  muted = false;
  watchPhones(false);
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
  watchPhones(false);
  fade = setInterval(() => {
    i += 1;
    p.volume = from * (1 - i / steps);
    if (i >= steps) stopAmbient();
  }, ms / steps);
}
