// 디자인 토큰 — 화면 코드에 색·크기 하드코딩 금지(프로젝트 규칙과 같은 원칙).
import type { MascotState } from '@/domain/rules';

// 6차 라이트(주인님 12/13 확정, docs/v4/design/round5·round6): 밝은 바탕 + 흰 라운드 칸 + 슬레이트 글자 + 더스티 로즈 포인트(톤 B).
// "빨강·남색이 너무 쨍해" → 넓은 면에 진한 색 금지. 진한 색은 글자·작은 포인트에만.
// 대비(흰 칸 기준): ink 9.4, inkSub 5.0, accentInk 7.4, onAccent(버튼 글자) on accentFill 5.4. accent(#C9707A)·iconDim 은 그림·선 전용(글자 금지).
// 칸의 '살짝 두께' = 아래 테두리 edge. 크림·베이지·갈색 테두리는 쓰지 않는다(주인님 취향).
export const color = {
  bg: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF0F5',
  ink: '#3B4660',
  inkStrong: '#2E3850', // 선택된 탭·큰 숫자
  inkSub: '#667085',
  inkFaint: '#667085',
  iconDim: '#8E97B3',
  line: '#E3E6EF', // 칸 테두리
  noteLine: '#C9CFDC', // 한마디 쪽지 테두리
  edge: '#DDE1EC', // 칸 아래 두께
  hair: '#EEF0F5', // 목록 구분선
  track: '#E6E9F2', // 막대 홈
  barFill: '#8C95B0', // 막대 그래프(그림 3:1)
  accent: '#C9707A', // 더스티 로즈 — 집중 진행 링·막대·집게 같은 그림 포인트(글자 금지)
  accentFill: '#EBBFC6', // 집중 시작 버튼 면
  accentEdge: '#D9A6AE', // 집중 시작 버튼 아래 두께
  onAccent: '#7A3340', // 집중 시작 버튼 글자·아이콘
  accentInk: '#8A3D49', // 장밋빛 글자(라벨)
  accentSoft: '#F8E6E8',
  good: '#1F6B47',
  goodSoft: '#E2F2EA',
  warn: '#8A5A00',
  warnSoft: '#FFF1CC',
  calm: '#DDE2EE', // 선택된 탭 면·보통 버튼 면
  calmEdge: '#C9D0E0',
  calmSoft: '#ECEEF4', // 남색 계열 아이콘 동그라미
  dark: '#3B4660',
  onDark: '#FFFFFF',
  scrim: '#3B466047', // 28% 슬레이트(진한 가림막 금지)
  aura: '#C9707A', // 집중 무대 뒤 오라에만
  bokeh: '#C9D2F0',
  on: '#C9707A', // 스위치 켜짐 트랙
  off: '#B4BBCF', // 스위치 꺼짐 트랙
} as const;

// 배경은 한 색으로 통일. 상태는 토끼 그림·문구로 전한다. 키는 화면 코드 호환용.
export const stateTint: Record<MascotState, string> = {
  clear: color.bg,
  wobbly: color.bg,
  dizzy: color.bg,
  reeling: color.bg,
  focus: color.bg,
  praise: color.bg,
};

// 간격 기준(주인님 12/13 '빽빽하게 붙이지 말 것'): 칸 사이 gap ≥ 16(l), 섹션 사이 ≥ 28(section).
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24, section: 28, xxxl: 32, gutter: 20 } as const;
export const radius = { s: 14, m: 20, l: 24, xl: 28, btn: 18, pill: 999 } as const; // 입력 14, 버튼 18, 칸 20, 큰 칸 24, 시트 28

export const type = {
  // 12·13·15·17·20·22·28·34 (+타이머 64).
  timer: { fontSize: 64, lineHeight: 72, fontWeight: '600' as const, letterSpacing: -1.5 },
  quote: { fontSize: 22, lineHeight: 32, fontWeight: '800' as const, letterSpacing: -0.4 }, // 하루 한마디(빨랫줄 쪽지) — 쪽지 폭에 맞춰 22
  num: { fontSize: 28, lineHeight: 32, fontWeight: '900' as const, letterSpacing: -0.6 }, // 칸 안 큰 숫자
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

