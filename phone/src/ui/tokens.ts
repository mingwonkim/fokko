// 디자인 토큰 — 화면 코드에 색·크기 하드코딩 금지(프로젝트 규칙과 같은 원칙).
// 값은 docs/v4/app-design-spec.md 3절(astra 설계서) 기준. 강조색은 민트 하나.
import type { MascotState } from '@/domain/rules';

export const color = {
  bg: '#F3F8F6',
  surface: '#FFFFFF',
  surfaceMuted: '#DCE8E2',
  ink: '#1F302B',
  inkSub: '#52685E',
  inkFaint: '#71877D',
  line: '#DCE8E2',
  accent: '#246454',
  accentInk: '#1B4C40',
  accentSoft: '#DDEFE7',
  onAccent: '#FFFFFF',
  good: '#246454',
  goodSoft: '#DDEFE7',
  warn: '#C27A12',
  warnSoft: '#FFF1DB',
  dark: '#1F302B',
  onDark: '#FFFFFF',
  scrim: 'rgba(31,48,43,0.45)',
} as const;

export const stateTint: Record<MascotState, string> = {
  clear: '#E3F4EA',
  wobbly: '#EAF1ED',
  dizzy: '#EDF0EE',
  reeling: '#E1E7E4',
  focus: '#E4F5ED',
  praise: '#E3F4EA',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32, gutter: 20 } as const;
export const radius = { s: 12, m: 20, l: 24, xl: 32, pill: 999 } as const;

export const type = {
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
  press: { damping: 18, stiffness: 320 },
  sheet: { damping: 22, stiffness: 220 },
  pressScale: 0.97,
} as const;

