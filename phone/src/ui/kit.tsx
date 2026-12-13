import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text as RNText, View, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, useReducedMotion } from 'react-native-reanimated';
import { useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { color, motion, radius, size, space, type as T } from './tokens';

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

export function Screen({ children, bg = color.bg, scroll = true, pad = true, bottomInset = 120, footer }: { children: ReactNode; bg?: string; scroll?: boolean; pad?: boolean; bottomInset?: number; footer?: ReactNode }) {
  const inner = <View style={[pad && { paddingHorizontal: space.gutter }, { gap: space.xxl }]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top']}>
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

export function Card({ children, style, tone = 'surface' }: { children: ReactNode; style?: ViewStyle; tone?: 'surface' | 'muted' | 'dark' | 'accent' }) {
  const bg = { surface: color.surface, muted: color.surfaceMuted, dark: color.dark, accent: color.accentSoft }[tone];
  return <View style={[{ backgroundColor: bg, borderRadius: radius.m, padding: space.xl }, style]}>{children}</View>;
}

export function Press({ onPress, children, style, disabled, label }: { onPress?: () => void; children: ReactNode; style?: ViewStyle | ViewStyle[]; disabled?: boolean; label?: string }) {
  const s = useSharedValue(1);
  const reduce = useReducedMotion();
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => { if (!reduce) s.set(withSpring(motion.pressScale, motion.press)); }}
      onPressOut={() => { s.set(withSpring(1, motion.press)); }}>
      <Animated.View style={[a, style]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Button({ title, onPress, kind = 'primary', icon, style, disabled }: { title: string; onPress?: () => void; kind?: 'primary' | 'dark' | 'ghost' | 'soft' | 'light'; icon?: ReactNode; style?: ViewStyle; disabled?: boolean }) {
  const k = {
    primary: { bg: color.accent, fg: color.onAccent }, // 집중 시작 전용(빨강)
    dark: { bg: color.ink, fg: color.bg }, // 일반 주 버튼: 밝은 면 + 남색 글자
    soft: { bg: color.surfaceMuted, fg: color.ink }, // 보조: 어두운 채움
    light: { bg: color.surface, fg: color.ink },
    ghost: { bg: 'transparent', fg: color.inkFaint },
  }[kind] as { bg: string; fg: string; border?: string };
  return (
    <Press onPress={onPress} label={title} disabled={disabled} style={[st.button, kind === 'ghost' ? st.ghost : {}, { backgroundColor: disabled ? color.surfaceMuted : k.bg }, k.border ? { borderWidth: 1, borderColor: k.border } : {}, style ?? {}]}>
      {icon}
      <Text v={kind === 'ghost' ? 'label' : 'bodyStrong'} c={disabled ? color.inkSub : k.fg} style={kind === 'ghost' ? undefined : { fontWeight: '700' }}>{title}</Text>
    </Press>
  );
}

export function Chip({ text, tone = 'muted', icon }: { text: string; tone?: 'muted' | 'good' | 'accent' | 'warn' | 'dark'; icon?: ReactNode }) {
  const t = {
    muted: [color.surfaceMuted, color.inkSub],
    good: [color.goodSoft, color.good],
    accent: [color.accentSoft, color.accentInk],
    warn: [color.warnSoft, color.warn],
    dark: [color.dark, color.onDark],
  }[tone];
  return (
    <View style={[st.chip, { backgroundColor: t[0] }]}>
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
        <Text v="caption" c={color.inkFaint}>{title}</Text>
        {action}
      </View>
      {children}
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
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, height: 26, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.row, paddingVertical: space.m },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hair },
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

/** 켜기/끄기: 빨강을 쓰지 않는 스위치(켜짐 = 밝은 회청 트랙 + 흰 손잡이, 꺼짐 = 어두운 트랙 + 회색 손잡이) */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: color.on, false: color.surfaceMuted }} thumbColor={value ? color.onAccent : color.inkFaint} ios_backgroundColor={color.surfaceMuted} {...({ activeThumbColor: color.onAccent } as object)} />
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
      <Text v="micro" c={color.inkFaint}>{label}</Text>
      <Text v={v} c={c}>{text}</Text>
    </View>
  );
}

