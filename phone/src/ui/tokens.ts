// 디자인 토큰 — 화면 코드에 색·크기 하드코딩 금지(프로젝트 규칙과 같은 원칙).
// 값은 docs/v4/app-design-spec.md 기준. 1차 골격은 임시값, 설계서 도착 후 교체.
import type { MascotState } from '@/domain/rules';

export const color = {
  bg: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF0F6',
  ink: '#16181D',
  inkSub: '#5B6070',
  inkFaint: '#9AA0AE',
  line: '#E3E6EE',
  accent: '#3D63DD',
  accentInk: '#2747B0',
  accentSoft: '#E6ECFF',
  onAccent: '#FFFFFF',
  good: '#2E9E6A',
  goodSoft: '#E3F5EC',
  warn: '#C27A12',
  warnSoft: '#FFF1DB',
  dark: '#16181D',
  onDark: '#FFFFFF',
  scrim: 'rgba(22,24,29,0.45)',
} as const;

export const stateTint: Record<MascotState, string> = {
  clear: '#EAF4FF',
  calm: '#EEF0FF',
  sleepy: '#F3EEFF',
  tired: '#FDF0F4',
  asleep: '#E9EAF6',
  focus: '#E6F5EF',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, xxxl: 32, gutter: 20 } as const;
export const radius = { s: 10, m: 16, l: 22, xl: 28, pill: 999 } as const;

export const type = {
  hero: { fontSize: 56, lineHeight: 60, fontWeight: '800' as const, letterSpacing: -1.5 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.6 },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' as const, letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' as const },
  bodyStrong: { fontSize: 16, lineHeight: 23, fontWeight: '600' as const },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '500' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
} as const;

export const size = { tabBar: 64, button: 56, row: 56, touch: 44 } as const;

export const motion = {
  press: { damping: 18, stiffness: 320 },
  sheet: { damping: 22, stiffness: 220 },
  pressScale: 0.97,
} as const;

export const mascotColor = {
  body: '#FFB59A',
  cheek: '#FF8E7A',
  ink: '#2A2126',
  line: '#E0866B',
  shadow: 'rgba(42,33,38,0.08)',
  prop: '#FFFFFF',
} as const;
