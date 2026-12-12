// 디자인 토큰 — 화면 코드에 색·크기 하드코딩 금지(프로젝트 규칙과 같은 원칙).
import type { MascotState } from '@/domain/rules';

// 색은 docs/v4/design/app-design-spec.md 4절(astra 12/13) — 앱 아이콘(남색 #1B2342 + 빨강 오라)과 같은 다크 남색.
// 빨강(accent)은 '집중 실행'에만: 집중 시작 버튼·집중 무대. 주의·한계는 warn(황색), 완료는 흰 체크. 작은 글자에 accent 금지(accentInk 사용).
export const color = {
  bg: '#141A2E',
  surface: '#1B2342',
  surfaceMuted: '#29324D',
  ink: '#F7F8FC',
  inkSub: '#C3CADD',
  inkFaint: '#A4AEC6',
  line: '#78849E',
  hair: '#2C3553', // 목록 구분선(장식용, 대비 요구 없음)
  accent: '#B22A36', // 아이콘 '차분 1' 오라(#A82E3B)와 같은 깊은 빨강, 흰 글자 대비 6.4:1
  accentInk: '#FFADB4',
  accentSoft: '#3A2538',
  onAccent: '#FFFFFF',
  good: '#D5DAE6',
  goodSoft: '#28334B',
  warn: '#F3C478',
  warnSoft: '#3B3024',
  dark: '#101528',
  onDark: '#F7F8FC',
  scrim: '#00000099',
  aura: '#A82E3B', // 토끼 뒤 오라(불투명도 ≤ .22, 글자 뒤 금지)
  bokeh: '#5D6FA8', // 배경 심도 흐린 빛
  on: '#7F92D8', // 스위치 켜짐 트랙(흰 손잡이와 대비)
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
export const radius = { s: 12, m: 20, l: 24, xl: 32, pill: 999 } as const; // 입력·버튼 12, 카드 20, 시트 24

export const type = {
  quote: { fontSize: 26, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.6 }, // 하루 한마디(홈 주인공)
  hero: { fontSize: 48, lineHeight: 56, fontWeight: '700' as const, letterSpacing: -1 },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.6 },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' as const },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
} as const;

export const size = { tabBar: 64, button: 56, row: 56, touch: 48 } as const;

export const motion = {
  press: { damping: 24, stiffness: 320 },
  sheet: { damping: 28, stiffness: 240, overshootClamping: true },
  pressScale: 0.98,
} as const;

