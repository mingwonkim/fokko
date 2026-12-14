import { type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text as RNText, View, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, useReducedMotion } from 'react-native-reanimated';
import { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Minus, Plus } from 'lucide-react-native';
import { color, motion, pastel, radius, size, space, type as T, type Tint } from './tokens';

// 웹: 한글을 단어 단위로 줄바꿈(iOS는 hangul-word)
const KEEP_ALL = { wordBreak: 'keep-all' } as unknown as TextStyle;
type TextProps = { v?: keyof typeof T; c?: string; style?: TextStyle | TextStyle[]; children: ReactNode; center?: boolean; num?: boolean; lines?: number };
export function Text({ v = 'body', c = color.ink, style, children, center, num, lines }: TextProps) {
  return (
    <RNText
      numberOfLines={lines}
      lineBreakStrategyIOS="hangul-word"
      style={[T[v], { color: c }, center && { textAlign: 'center' }, num && { fontVariant: ['tabular-nums'] }, KEEP_ALL, style]}>
      {children}
    </RNText>
  );
}

export function Screen({ children, bg = color.bg, scroll = true, pad = true, bottomInset = 140, footer, sky }: { children: ReactNode; bg?: string; scroll?: boolean; pad?: boolean; bottomInset?: number; footer?: ReactNode; sky?: string }) {
  const inner = <View style={[pad && { paddingHorizontal: space.gutter }, { gap: space.section }]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top']}>
      {/* 화면 위 단색 언덕 띠(v5, Fable 12/15): 그라데이션 대신 홈 마당처럼 둥근 언덕 선으로 끝난다. 시트·모달엔 안 씀 */}
      {sky ? (
        <Svg pointerEvents="none" width="100%" height={84} viewBox="0 0 390 84" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <Path d="M0 0 H390 V62 Q300 44 200 62 T0 70 Z" fill={sky} />
          <Path d="M390 62 Q300 44 200 62 T0 70" fill="none" stroke={color.outline} strokeOpacity={0.18} strokeWidth={2} />
        </Svg>
      ) : null}
      {scroll ? <ScrollView contentContainerStyle={{ paddingTop: space.s, paddingBottom: bottomInset }} showsVerticalScrollIndicator={false}>{inner}</ScrollView> : <View style={{ flex: 1, paddingTop: space.s }}>{inner}</View>}
      {footer ? (
        <SafeAreaView edges={['bottom']} style={{ paddingHorizontal: space.gutter, paddingTop: space.m, paddingBottom: space.l, gap: space.xs, backgroundColor: bg }}>
          <Svg pointerEvents="none" width="100%" height={16} style={{ position: 'absolute', top: -16, left: 0, right: 0 }}>
            <Defs><LinearGradient id="ff" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={bg} stopOpacity={0} /><Stop offset="1" stopColor={bg} stopOpacity={1} /></LinearGradient></Defs>
            <Rect width="100%" height={16} fill="url(#ff)" />
          </Svg>
          {footer}
        </SafeAreaView>
      ) : null}
    </SafeAreaView>
  );
}

/** 역할 파스텔 칸: 연한 색 면 + 같은 계열 테두리·얇은 아래 두께 */
export function tintStyle(tint: Tint): ViewStyle {
  const p = pastel[tint];
  return { backgroundColor: p.bg, borderWidth: 1, borderColor: p.edge, borderBottomWidth: 3, borderBottomColor: p.edge };
}

export function Card({ children, style, tone = 'surface', tint }: { children: ReactNode; style?: ViewStyle; tone?: 'surface' | 'muted' | 'dark' | 'accent'; tint?: Tint }) {
  const bg = { surface: color.surface, muted: color.surfaceMuted, dark: color.dark, accent: color.accentSoft }[tone];
  // 흰 칸: 옅은 테두리 + 아래 두께(살짝 도톰). 다른 톤은 면만. tint 를 주면 역할 파스텔.
  const edge = tint ? tintStyle(tint) : tone === 'surface' ? st.cardEdge : null;
  return <View style={[{ backgroundColor: bg, borderRadius: radius.m, padding: space.xl }, edge, style]}>{children}</View>;
}

export function Press({ onPress, children, style, disabled, label, haptic }: { onPress?: () => void; children: ReactNode; style?: ViewStyle | ViewStyle[]; disabled?: boolean; label?: string; haptic?: boolean }) {
  const s = useSharedValue(1);
  const reduce = useReducedMotion();
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => { if (haptic && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress?.(); }}
      onPressIn={() => { if (!reduce) s.set(withSpring(motion.pressScale, motion.press)); }}
      onPressOut={() => { s.set(withSpring(1, motion.press)); }}>
      <Animated.View style={[a, style]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Button({ title, onPress, kind = 'primary', icon, style, disabled }: { title: string; onPress?: () => void; kind?: 'hero' | 'primary' | 'dark' | 'ghost' | 'soft' | 'light'; icon?: ReactNode; style?: ViewStyle; disabled?: boolean }) {
  const k = {
    hero: { bg: color.heroFill, fg: color.onAccent, edge: color.heroEdge, border: color.heroEdge }, // v5 주인공(집중 시작): 더 크고 통통하게
    primary: { bg: color.accentFill, fg: color.onAccent, edge: color.accentEdge }, // 집중 시작 전용(장밋빛 면)
    dark: { bg: color.surface, fg: color.inkStrong, edge: color.calmEdge, border: color.calmEdge }, // 일반 주 버튼: 흰 면 + 슬레이트 테두리(연슬레이트 면은 선택 표시 전용)
    soft: { bg: color.surface, fg: color.ink, edge: color.edge, border: color.line }, // 보조: 흰 칸
    light: { bg: color.surface, fg: color.ink, edge: color.edge, border: color.line },
    ghost: { bg: 'transparent', fg: color.inkSub },
  }[kind] as { bg: string; fg: string; border?: string; edge?: string };
  const edge = k.edge && !disabled ? { borderBottomWidth: 4, borderBottomColor: k.edge } : {};
  return (
    <Press onPress={onPress} label={title} disabled={disabled} haptic={kind === 'hero' || kind === 'primary'} style={[st.button, kind === 'ghost' ? st.ghost : {}, kind === 'hero' ? st.hero : {}, { backgroundColor: disabled ? color.surfaceMuted : k.bg }, k.border ? { borderWidth: kind === 'hero' ? 2 : 1.5, borderColor: k.border } : {}, edge, style ?? {}]}>
      {icon}
      <Text v={kind === 'ghost' ? 'label' : kind === 'hero' ? 'hero2' : 'bodyStrong'} c={disabled ? color.inkSub : k.fg} style={kind === 'ghost' ? undefined : { fontWeight: '700' }}>{title}</Text>
    </Press>
  );
}

export function Chip({ text, tone = 'muted', icon, bg }: { text: string; tone?: 'muted' | 'good' | 'accent' | 'warn' | 'dark'; icon?: ReactNode; bg?: string }) {
  const t = {
    muted: [color.surfaceMuted, color.inkSub],
    good: [color.goodSoft, color.good],
    accent: [color.accentSoft, color.accentInk],
    warn: [color.warnSoft, color.warn],
    dark: [color.dark, color.onDark],
  }[tone];
  return (
    <View style={[st.chip, { backgroundColor: bg ?? t[0] }]}>
      {icon}
      <Text v="caption" c={t[1]}>{text}</Text>
    </View>
  );
}

export function Bar({ ratio, fill = color.ink, track = color.track, h = 4 }: { ratio: number; fill?: string; track?: string; h?: number }) {
  const w = useSharedValue(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const r = Math.min(1, Math.max(0, ratio));
    w.value = reduce ? r : withTiming(r, { duration: 700 });
  }, [ratio, reduce, w]);
  const a = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ height: h, borderRadius: h, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height: h, borderRadius: h, backgroundColor: fill }, a]} />
    </View>
  );
}

export function Row({ left, title, sub, right, onPress, last }: { left?: ReactNode; title: string; sub?: string; right?: ReactNode; onPress?: () => void; last?: boolean }) {
  const body = (
    <View style={[st.row, !last && st.rowLine]}>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <Text v="bodyStrong">{title}</Text>
        {sub ? <Text v="label" c={color.inkSub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? <Press onPress={onPress} label={title}>{body}</Press> : body;
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text v="caption" c={color.inkSub} style={{ fontWeight: '700' }}>{title}</Text>
        {action}
      </View>
      <View style={{ gap: space.xl }}>{children}</View>
    </View>
  );
}

export function AppIcon({ glyph, bg, s = 36 }: { glyph: string; bg: string; s?: number }) {
  return (
    <View style={{ width: s, height: s, borderRadius: s * 0.28, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text v="label" c="#fff" style={{ fontWeight: '800', fontSize: s * 0.42 }}>{glyph}</Text>
    </View>
  );
}

export function IconButton({ children, onPress, label, bg = 'transparent' }: { children: ReactNode; onPress?: () => void; label: string; bg?: string }) {
  return (
    <Press onPress={onPress} label={label} style={{ width: size.touch, height: size.touch, borderRadius: size.touch, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </Press>
  );
}

const st = StyleSheet.create({
  ghost: { height: size.touch },
  button: { height: size.button, borderRadius: radius.btn, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, paddingHorizontal: space.xxl },
  hero: { height: size.hero, borderRadius: radius.pill, paddingHorizontal: space.xxl },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, height: 26, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.row, paddingVertical: space.m },
  rowLine: { borderBottomWidth: 1.5, borderBottomColor: color.hair },
  cardEdge: { borderWidth: 1.5, borderColor: color.line, borderBottomWidth: 4, borderBottomColor: color.edge },
});

export function TopBar({ title, onBack, right }: { title?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <View style={{ height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {onBack ? <IconButton label="뒤로" onPress={onBack}><ChevronLeft size={22} color={color.ink} /></IconButton> : <View style={{ width: size.touch }} />}
      {title ? <Text v="bodyStrong">{title}</Text> : null}
      {right ?? <View style={{ width: size.touch }} />}
    </View>
  );
}

/** 켜기/끄기: 켜짐 = 장밋빛 트랙, 꺼짐 = 회청 트랙, 손잡이는 늘 흰색 */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: color.on, false: color.off }} thumbColor="#FFFFFF" ios_backgroundColor={color.off} {...({ activeThumbColor: '#FFFFFF' } as object)} />
  );
}

// 앱 아이콘의 '얕은 심도' 배경: 남색 위 흐린 빛 몇 개. 정지 그림(모션 없음), 화면 맨 뒤에 깔린다.
const BOKEH = [[0.85, 0.02, 220, 0.16]] as const;
export function Backdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="bk" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color.bokeh} stopOpacity={1} />
            <Stop offset="1" stopColor={color.bokeh} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {BOKEH.map(([x, y, r, o], i) => <Circle key={i} cx={`${x * 100}%`} cy={`${y * 100}%`} r={r} fill="url(#bk)" opacity={o} />)}
      </Svg>
    </View>
  );
}

/** 토끼 뒤 오라(아이콘과 같은 결). 윤곽 가까이 진하고 바깥으로 사라진다. 빨강(기본)은 집중 무대에만, 그 밖엔 tint=color.bokeh. */
export function Aura({ size: s, strength = 0.22, tint = color.aura }: { size: number; strength?: number; tint?: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: s, height: s }}>
      <Svg width={s} height={s}>
        <Defs>
          <RadialGradient id="au" cx="50%" cy="52%" r="50%">
            <Stop offset="0" stopColor={tint} stopOpacity={strength} />
            <Stop offset="0.55" stopColor={tint} stopOpacity={strength * 0.6} />
            <Stop offset="1" stopColor={tint} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={s / 2} cy={s * 0.52} rx={s / 2} ry={s * 0.46} fill="url(#au)" />
      </Svg>
    </View>
  );
}

/** 하루 한마디: 문장마다 줄을 바꿔 끊어 읽게(1~3문장 기준). 위 작은 라벨. */
export function Quote({ line, label = '오늘의 한마디', v = 'quote', c = color.ink }: { line: string; label?: string; v?: keyof typeof T; c?: string }) {
  const text = line.split(/(?<=[.!?])\s+/).join('\n');
  return (
    <View style={{ gap: space.m }} accessible accessibilityLabel={`${label}. ${line}`}>
      <Text v="micro" c={color.ink}>{label}</Text>
      <Text v={v} c={c}>{text}</Text>
    </View>
  );
}


/** 둥근 아이콘 동그라미(연한 면 + 진한 같은 계열 아이콘). 칸·설정 줄 왼쪽에. */
export function IconBadge({ children, bg = color.calmSoft, s = 40 }: { children: ReactNode; bg?: string; s?: number }) {
  return <View style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/** 큰 숫자 칸: 아이콘 동그라미 + 작은 이름 + 큰 숫자(단위는 작게). */
export function StatCell({ icon, badge, label, value, unit, style, tint }: { icon: ReactNode; badge?: string; label: string; value: string; unit?: string; style?: ViewStyle; tint?: Tint }) {
  const b = tint ? color.surface : badge;
  return (
    <View style={[st2.cell, tint ? tintStyle(tint) : st.cardEdge, style]} accessible accessibilityLabel={`${label} ${value}${unit ?? ''}`}>
      <IconBadge bg={b}>{icon}</IconBadge>
      <View style={{ flex: 1 }}>
        <Text v="caption" c={tint ? pastel[tint].ink : color.inkSub} style={{ fontWeight: '700' }}>{label}</Text>
        <Text v="num" c={color.inkStrong} num lines={1}>{value}{unit ? <Text v="label" c={color.inkStrong} style={{ fontWeight: '800' }}>{unit}</Text> : null}</Text>
      </View>
    </View>
  );
}

/** 오늘의 한마디 쪽지: 빨랫줄에 장밋빛 집게로 걸린 흰 종이(1도 기울임). 문장마다 줄을 바꾼다. 글자는 모두 본문색(주인님 12/13 '빨간 글씨 없애') */
export function NoteCard({ line, label = '오늘의 한마디' }: { line: string; label?: string }) {
  const text = line.split(/(?<=[.!?])\s+/).join('\n');
  return (
    <View style={st2.note} accessible accessibilityLabel={`${label}. ${line}`}>
      <View style={[st2.pin, { left: 40 }]} />
      <View style={[st2.pin, { right: 40 }]} />
      <Text v="caption" c={color.ink} style={{ fontWeight: '800', marginBottom: space.s }}>{label}</Text>
      <Text v="quote" c={color.ink}>{text}</Text>
    </View>
  );
}

const st2 = StyleSheet.create({
  cell: { flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 14, paddingVertical: space.m, borderRadius: radius.m, backgroundColor: color.surface },
  note: {
    backgroundColor: color.surface, borderRadius: 14, borderWidth: 2, borderColor: color.noteLine, paddingTop: space.xl, paddingBottom: space.xl, paddingHorizontal: space.xl, transform: [{ rotate: '-1deg' }],
    shadowColor: color.ink, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  pin: { position: 'absolute', top: -16, width: 12, height: 28, borderRadius: 4, backgroundColor: color.accent, borderWidth: 2, borderColor: color.ink },
});

/** 알약 모양 고르기(한 줄) */
export function Seg<T extends string | number>({ items, value, onChange }: { items: { v: T; t: string; icon?: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: color.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
      {items.map((i) => (
        <View key={String(i.v)} style={{ flex: 1 }}>
          <Press label={i.t} onPress={() => onChange(i.v)} style={{ height: 36, borderRadius: radius.pill, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: value === i.v ? pastel.butter.bg : 'transparent', borderWidth: 1.5, borderColor: value === i.v ? color.outline : 'transparent' }}>
            {i.icon}
            <Text v="label" c={value === i.v ? color.inkStrong : color.inkSub} style={value === i.v ? { fontWeight: '800' } : undefined}>{i.t}</Text>
          </Press>
        </View>
      ))}
    </View>
  );
}

/** − 값 + : 숫자 하나를 단계만큼 올리고 내린다 */
export function Stepper({ value, onChange, step, min, max, unit = '분', label }: { value: number; onChange: (v: number) => void; step: number; min: number; max: number; unit?: string; label: string }) {
  const btn = (d: number, off: boolean) => (
    <Press label={`${label} ${d > 0 ? '늘리기' : '줄이기'}`} disabled={off} onPress={() => onChange(Math.min(max, Math.max(min, value + d)))} style={{ width: size.touch, height: size.touch, borderRadius: size.touch, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line, opacity: off ? 0.4 : 1 }}>
      {d > 0 ? <Plus size={20} color={color.ink} /> : <Minus size={20} color={color.ink} />}
    </Press>
  );
  return (
    <View accessibilityLabel={`${label} ${value}${unit}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
      {btn(-step, value <= min)}
      <Text v="heading" num style={{ minWidth: 72, textAlign: 'center' }}>{value}{unit}</Text>
      {btn(step, value >= max)}
    </View>
  );
}
