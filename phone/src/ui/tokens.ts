// 디자인 토큰 — 화면 코드에 색·크기 하드코딩 금지(프로젝트 규칙과 같은 원칙).
import type { MascotState } from '@/domain/rules';

// 색은 docs/v4/design/app-design-spec.md 4절(astra 12/13) — 앱 아이콘(남색 #1B2342 + 빨강 오라)과 같은 다크 남색.
// 빨강(accent)은 '집중 실행'에만: 집중 시작 버튼·집중 무대. 주의·한계는 warn(황색), 완료는 흰 체크. 작은 글자에 accent 금지(accentInk 사용).
// 2차(Fable 12/13): 색은 배경·면·선·글자 3단·빨강만. 노랑·연보라 삭제. 대비(배경 #141A2E 기준): ink 15.9, inkSub 8.4, inkFaint 5.8.
// inkFaint 글자는 surfaceMuted 위에 쓰지 않는다(4.2:1). iconDim 은 아이콘·선 전용(글자 금지).
export const color = {
  bg: '#141A2E',
  surface: '#1B2240',
  surfaceMuted: '#2A3252',
  ink: '#F4F5FA',
  inkSub: '#AEB4CC',
  inkFaint: '#8E95B0',
  iconDim: '#6F7796',
  line: '#3A4468',
  hair: '#2A3252', // 목록 구분선
  track: '#232B4A', // 막대 홈
  accent: '#A82E3B', // 아이콘 '차분 1' 오라와 같은 빨강 — 집중 시작·진행에만. 흰 글자 대비 6.7:1
  accentInk: '#FFADB4',
  accentSoft: '#3A2538',
  onAccent: '#FFFFFF',
  good: '#D5DAE6',
  goodSoft: '#28334B',
  warn: '#F4F5FA', // 1차의 노랑은 강조색이 늘어 지움 — 넘침은 흰색 면으로 표시
  warnSoft: '#2A3252',
  dark: '#101528',
  onDark: '#F4F5FA',
  scrim: '#0A0D18B8',
  aura: '#A82E3B', // 집중 무대 뒤 오라에만
  bokeh: '#5D6FA8',
  on: '#AEB4CC', // 스위치 켜짐 트랙(흰 손잡이와 구분되는 밝은 회청)
} as const;

// 배경은 한 색으로 통일(Fable 12/13: 화면마다 다른 남색은 물 빠져 보임). 상태는 토끼 그림·문구로 전한다. 키는 화면 코드 호환용.
export const stateTint: Record<MascotState, string> = {
  clear: '#141A2E',
  wobbly: '#141A2E',
  dizzy: '#141A2E',
  reeling: '#141A2E',
  focus: '#141A2E',
  praise: '#141A2E',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32, gutter: 20 } as const;
export const radius = { s: 14, m: 20, l: 28, xl: 32, btn: 16, pill: 999 } as const; // 입력 14, 버튼 16, 카드 20, 시트 28

export const type = {
  // 2차: 12·13·15·17·20·28·34 (+타이머 64). 굵기 400·600·700만.
  timer: { fontSize: 64, lineHeight: 72, fontWeight: '600' as const, letterSpacing: -1.5 },
  quote: { fontSize: 26, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.4 }, // 하루 한마디(홈 주인공) — 28이면 긴 문장이 한 단어만 남기고 줄바꿈돼 26
  hero: { fontSize: 34, lineHeight: 40, fontWeight: '700' as const, letterSpacing: -0.6 },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.5 },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  body: { fontSize: 17, lineHeight: 26, fontWeight: '400' as const },
  bodyStrong: { fontSize: 17, lineHeight: 26, fontWeight: '600' as const },
  label: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.6 },
} as const;

export const size = { tabBar: 56, button: 56, row: 60, touch: 44 } as const;

export const motion = {
  press: { damping: 24, stiffness: 320 },
  sheet: { damping: 28, stiffness: 240, overshootClamping: true },
  pressScale: 0.98,
} as const;

