// 디자인 토큰 — 화면 코드에 색·크기 하드코딩 금지(프로젝트 규칙과 같은 원칙).
import type { MascotState } from '@/domain/rules';

// v6 A2 남색 '밤 달리기'(주인님 12/17 확정, docs/v6/refs.md·screens-a2): 크림 바탕 1 + 남색 강조 1 + 따뜻한 먹색 보조 1.
// 칸은 그림자·아래 두께 없이 바탕보다 한 단계 진한 톤으로만 구분, 선은 1px. 집중 화면만 남색 밤(night).
// 대비(크림 칸 #F4EFE7 기준): ink 13.6, inkSub 5.2, navy 13.9, onAccent(크림) on navy 14.9.
// v6 색 2안 세이지·머스터드(주인님 12/17, docs/v6/color): 버튼·구조는 남색 그대로, 진한 세이지는 진행선·오늘 막대·선택 표시·강조 숫자, 머스터드는 연속·목표·최고 표시 같은 작은 곳만. 넓은 면은 옅은 세이지 틴트(wash)만.
export const color = {
  bg: '#FBF8F3',
  surface: '#F4EFE7', // 칸 = 한 단계 진한 톤
  surfaceMuted: '#EEE8DE',
  ink: '#2B2724',
  inkStrong: '#1B2342', // 큰 숫자·선택된 칩 글자 = 남색(버튼과 한 가족, Fable 12/17)
  inkSub: '#6B625B',
  inkFaint: '#6B625B',
  iconDim: '#A39A90',
  line: '#E9E2D7', // 1px 선
  noteLine: '#E9E2D7',
  edge: '#F4EFE7', // 아래 두께 없앰(칸과 같은 색)
  hair: '#ECE6DC', // 목록 구분선
  track: '#ECE6DC', // 막대 홈
  barFill: '#DCD3C6', // 막대 그래프(오늘만 세이지)
  navy: '#1B2342', // 구조 색 — 버튼 면·테두리·체크 점
  accent: '#4C6A53', // 세이지 — 진행 선·오늘 막대·선택 표시·강조 숫자(크림 위 대비 5.6)
  accentFill: '#1B2342', // 집중 시작 버튼 면(남색)
  accentEdge: '#1B2342',
  onAccent: '#FBF8F3', // 남색·세이지 위 글자·아이콘(크림)
  accentInk: '#4C6A53',
  accentSoft: '#DFE7DC',
  wash: '#EDF0E8', // 넓은 면 틴트(세이지 아주 옅게) — 홈 숫자·토끼 칸, 기록 토끼 동그라미
  mustard: '#8C6419', // 작은 포인트만(크림 위 대비 5.0): 연속·목표 채움·최고 기록 점
  mustardSoft: '#F3EBDA',
  good: '#4C6A53',
  goodSoft: '#EDF0E8',
  warn: '#7A5500',
  warnSoft: '#F6EEDA',
  calm: '#EEE8DE', // 선택된 칸 면·보통 버튼 면
  calmEdge: '#DDD5C8',
  calmSoft: '#EEE8DE', // 아이콘 동그라미
  dark: '#1B2342',
  onDark: '#FBF8F3',
  scrim: '#1B234247', // 28% 남색 가림막
  aura: '#1B2342', // (쓰지 않음, 호환용)
  bokeh: '#EEE8DE',
  on: '#4C6A53', // 스위치 켜짐 트랙(세이지)
  off: '#DDD5C8', // 스위치 꺼짐 트랙
  over: '#B4483F', // 한계 넘음 경고 전용(막대·배지)
  // 밤 달리기(집중 화면 시그니처): 남색 밤 + 크림 글자, 지나온 선은 크림, 남은 선은 크림 25%.
  night: '#232641',
  nightInk: '#FBF8F3',
  nightSub: '#FBF8F3A6',
  nightLine: '#FBF8F340',
  nightCard: '#FBF8F314', // 남색 위 안내 칸
  nightSage: '#A9C2AB', // 밤 위 지나온 선·진행 고리(옅은 세이지, 남색 밤 위 대비 7.4)
  // v5 소품 색(호환용 별칭) — 소품은 v6에서 모두 없앴다.
  paper: '#F4EFE7',
  outline: '#2B2724',
  artOutline: '#2B2724',
  tape: '#E9E2D7',
  wood: '#EEE8DE',
  heroFill: '#1B2342', // 주인공 버튼 = 남색 면
  heroEdge: '#1B2342',
} as const;

// v6: 역할별 파스텔 대신 세 톤만 — 크림(기본), 세이지(진행·완료·안내), 머스터드(연속·목표). 키는 화면 코드 호환용.
const tone = { bg: '#F4EFE7', edge: '#E9E2D7', ink: '#1B2342', mid: '#DCD3C6', strong: '#1B2342' };
const sage = { bg: '#EDF0E8', edge: '#DFE7DC', ink: '#4C6A53', mid: '#DFE7DC', strong: '#4C6A53' };
const mustard = { bg: '#F6F1E6', edge: '#EDE3CC', ink: '#7A5500', mid: '#E9DCBC', strong: '#8C6419' };
export const pastel = { sky: sage, mint: sage, butter: mustard, blush: tone, lilac: tone } as const;
export type Tint = keyof typeof pastel;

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

// v6 글꼴(assets/fonts, _layout 에서 읽음): 숫자 Fraunces, 한마디·제목 고운바탕. 나머지는 시스템 글꼴.
export const font = { num: 'Fraunces-Regular', numLight: 'Fraunces-Light', serif: 'GowunBatang-Regular', serifBold: 'GowunBatang-Bold' } as const;
// 큰 숫자(홈 오늘 집중·기록 이번 주): 숫자는 Fraunces, 단위는 고운바탕 작게.
export const big = { fontFamily: font.num, fontSize: 72, lineHeight: 76, fontWeight: '400' as const, letterSpacing: -2 } as const;

export const type = {
  // 12·13·15·17·20·22·28·34 (+타이머 64).
  timer: { fontFamily: font.numLight, fontSize: 88, lineHeight: 96, fontWeight: '400' as const, letterSpacing: -3 }, // v6: 세리프 숫자(Fraunces)
  quote: { fontFamily: font.serif, fontSize: 19, lineHeight: 31, fontWeight: '400' as const, letterSpacing: -0.2 }, // v5: 집중 시작 버튼보다 약하게(Fable 12/15)
  hero2: { fontSize: 17, lineHeight: 24, fontWeight: '600' as const, letterSpacing: -0.1 }, // 주인공 버튼 글자(v5)
  sentence: { fontSize: 17, lineHeight: 26, fontWeight: '500' as const, letterSpacing: -0.2 }, // 숫자 칸 대신 문장 요약(v5): 숫자만 굵게 // 하루 한마디(빨랫줄 쪽지) — 쪽지 폭에 맞춰 22
  num: { fontFamily: font.num, fontSize: 30, lineHeight: 34, fontWeight: '400' as const, letterSpacing: -0.6 }, // 칸 안 큰 숫자
  hero: { fontFamily: font.num, fontSize: 44, lineHeight: 48, fontWeight: '400' as const, letterSpacing: -1 },
  title: { fontFamily: font.serifBold, fontSize: 27, lineHeight: 36, fontWeight: '400' as const, letterSpacing: -0.4 },
  heading: { fontSize: 20, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  body: { fontSize: 17, lineHeight: 26, fontWeight: '400' as const },
  bodyStrong: { fontSize: 17, lineHeight: 26, fontWeight: '600' as const },
  label: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.6 },
} as const;

export const size = { tabBar: 56, button: 56, hero: 64, row: 60, touch: 44, propLine: 1.5 } as const;

export const motion = {
  press: { damping: 24, stiffness: 320 },
  sheet: { damping: 28, stiffness: 240, overshootClamping: true },
  pressScale: 0.97, // v5 누름 스프링
  enter: 150, // 화면 첫 등장 페이드(ms) — 튀어나오는 등장 금지(주인님 12/15)
} as const;

