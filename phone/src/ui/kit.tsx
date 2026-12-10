import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text as RNText, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, useReducedMotion } from 'react-native-reanimated';
import { useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { color, motion, radius, size, space, type as T } from './tokens';

type TextProps = { v?: keyof typeof T; c?: string; style?: TextStyle | TextStyle[]; children: ReactNode; center?: boolean; num?: boolean; lines?: number };
export function Text({ v = 'body', c = color.ink, style, children, center, num, lines }: TextProps) {
  return (
    <RNText
      numberOfLines={lines}
      style={[T[v], { color: c }, center && { textAlign: 'center' }, num && { fontVariant: ['tabular-nums'] }, style]}>
      {children}
    </RNText>
  );
}

export function Screen({ children, bg = color.bg, scroll = true, pad = true, bottomInset = 120 }: { children: ReactNode; bg?: string; scroll?: boolean; pad?: boolean; bottomInset?: number }) {
  const inner = <View style={[pad && { paddingHorizontal: space.gutter }, { gap: space.l }]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top']}>
      {scroll ? <ScrollView contentContainerStyle={{ paddingTop: space.s, paddingBottom: bottomInset }} showsVerticalScrollIndicator={false}>{inner}</ScrollView> : <View style={{ flex: 1, paddingTop: space.s }}>{inner}</View>}
    </SafeAreaView>
  );
}

export function Card({ children, style, tone = 'surface' }: { children: ReactNode; style?: ViewStyle; tone?: 'surface' | 'muted' | 'dark' | 'accent' }) {
  const bg = { surface: color.surface, muted: color.surfaceMuted, dark: color.dark, accent: color.accentSoft }[tone];
  return <View style={[{ backgroundColor: bg, borderRadius: radius.l, padding: space.xl }, style]}>{children}</View>;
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
    primary: { bg: color.accent, fg: color.onAccent },
    dark: { bg: color.dark, fg: color.onDark },
    soft: { bg: color.surfaceMuted, fg: color.ink },
    light: { bg: color.surface, fg: color.ink },
    ghost: { bg: 'transparent', fg: color.inkSub },
  }[kind];
  return (
    <Press onPress={onPress} label={title} disabled={disabled} style={[st.button, { backgroundColor: k.bg, opacity: disabled ? 0.4 : 1 }, style ?? {}]}>
      {icon}
      <Text v="bodyStrong" c={k.fg}>{title}</Text>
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

export function Bar({ ratio, fill = color.accent, track = color.surfaceMuted, h = 10 }: { ratio: number; fill?: string; track?: string; h?: number }) {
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
        <Text v="heading">{title}</Text>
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

export function IconButton({ children, onPress, label, bg = color.surface }: { children: ReactNode; onPress?: () => void; label: string; bg?: string }) {
  return (
    <Press onPress={onPress} label={label} style={{ width: size.touch, height: size.touch, borderRadius: size.touch, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </Press>
  );
}

const st = StyleSheet.create({
  button: { height: size.button, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, paddingHorizontal: space.xxl },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, height: 26, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.row, paddingVertical: space.m },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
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
