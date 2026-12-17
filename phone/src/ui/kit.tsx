import { type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text as RNText, View, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, useReducedMotion } from 'react-native-reanimated';
import { useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Minus, Plus } from 'lucide-react-native';
import { big, color, font, motion, pastel, radius, size, space, type as T, type Tint } from './tokens';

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

export function Screen({ children, bg = color.bg, scroll = true, pad = true, bottomInset = 140, footer }: { children: ReactNode; bg?: string; scroll?: boolean; pad?: boolean; bottomInset?: number; footer?: ReactNode; sky?: string }) {
  const inner = <View style={[pad && { paddingHorizontal: space.gutter }, { gap: space.section }]}>{children}</View>;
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

/** 역할 칸(v6): 테두리·두께 없이 한 단계 진한 톤 면만 */
export function tintStyle(tint: Tint): ViewStyle {
  return { backgroundColor: pastel[tint].bg };
}

export function Card({ children, style, tone = 'surface', tint }: { children: ReactNode; style?: ViewStyle; tone?: 'surface' | 'muted' | 'dark' | 'accent'; tint?: Tint }) {
  const bg = { surface: color.surface, muted: color.surfaceMuted, dark: color.dark, accent: color.accentSoft }[tone];
  // v6: 그림자·테두리 없이 바탕보다 한 단계 진한 톤으로만 구분.
  const edge = tint ? tintStyle(tint) : null;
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

export function Button({ title, onPress, kind = 'primary', icon, style, disabled }: { title: string; onPress?: () => void; kind?: 'hero' | 'primary' | 'dark' | 'ghost' | 'soft' | 'light' | 'night' | 'nightGhost'; icon?: ReactNode; style?: ViewStyle; disabled?: boolean }) {
  const k = {
    hero: { bg: color.heroFill, fg: color.onAccent }, // 주인공(집중 시작): 남색 면 + 크림 글자
    primary: { bg: color.accentFill, fg: color.onAccent },
    dark: { bg: 'transparent', fg: color.accent, border: color.accent }, // 일반 주 버튼: 남색 1px 테두리(바탕이 크림이든 톤 칸이든 보이게)
    soft: { bg: 'transparent', fg: color.ink, border: color.line }, // 보조: 1px 선만
    light: { bg: 'transparent', fg: color.ink, border: color.line },
    ghost: { bg: 'transparent', fg: color.inkSub },
    night: { bg: 'transparent', fg: color.nightInk, border: color.nightLine }, // 남색 밤(집중 화면) 위 보조
    nightGhost: { bg: 'transparent', fg: color.nightSub },
  }[kind] as { bg: string; fg: string; border?: string };
  return (
    <Press onPress={onPress} label={title} disabled={disabled} haptic={kind === 'hero' || kind === 'primary'} style={[st.button, kind === 'ghost' || kind === 'nightGhost' ? st.ghost : {}, kind === 'hero' ? st.hero : {}, { backgroundColor: disabled ? color.surfaceMuted : k.bg }, k.border ? { borderWidth: 1, borderColor: k.border } : {}, style ?? {}]}>
      {icon}
      <Text v={kind === 'ghost' || kind === 'nightGhost' ? 'label' : kind === 'hero' ? 'hero2' : 'bodyStrong'} c={disabled ? color.inkSub : k.fg} style={kind === 'ghost' || kind === 'nightGhost' ? undefined : { fontWeight: '600' }}>{title}</Text>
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
  button: { height: size.button, borderRadius: radius.s, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, paddingHorizontal: space.xxl },
  hero: { height: size.hero, borderRadius: radius.s + 2, paddingHorizontal: space.xxl },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, height: 26, borderRadius: radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.row, paddingVertical: space.m },
  rowLine: { borderBottomWidth: 1, borderBottomColor: color.hair },
  cardEdge: {},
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
      <Text v="caption" c={color.inkSub}>{label}</Text>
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
        <Text v="caption" c={color.inkSub}>{label}</Text>
        <Text v="num" c={color.inkStrong} num lines={1}>{value}{unit ? <Text v="label" c={color.inkSub}>{unit}</Text> : null}</Text>
      </View>
    </View>
  );
}

/** 오늘의 한마디(v6): 쪽지·집게 없이 작은 라벨 + 고운바탕 본문색 문장. 문장마다 줄을 바꾼다. */
export function NoteCard({ line, label = '오늘의 한마디' }: { line: string; label?: string }) {
  const text = line.split(/(?<=[.!?])\s+/).join('\n');
  return (
    <View style={{ gap: space.s }} accessible accessibilityLabel={`${label}. ${line}`}>
      <Text v="caption" c={color.inkSub}>{label}</Text>
      <Text v="quote" c={color.ink}>{text}</Text>
    </View>
  );
}

const st2 = StyleSheet.create({
  cell: { flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: 14, paddingVertical: space.m, borderRadius: radius.m, backgroundColor: color.surface },
});

/** 알약 모양 고르기(한 줄) */
export function Seg<T extends string | number>({ items, value, onChange }: { items: { v: T; t: string; icon?: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: color.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
      {items.map((i) => (
        <View key={String(i.v)} style={{ flex: 1 }}>
          <Press label={i.t} onPress={() => onChange(i.v)} style={{ height: 36, borderRadius: radius.pill, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: value === i.v ? color.bg : 'transparent' }}>
            {i.icon}
            <Text v="label" c={value === i.v ? color.accent : color.inkSub} style={value === i.v ? { fontWeight: '600' } : undefined}>{i.t}</Text>
          </Press>
        </View>
      ))}
    </View>
  );
}

/** − 값 + : 숫자 하나를 단계만큼 올리고 내린다 */
export function Stepper({ value, onChange, step, min, max, unit = '분', label }: { value: number; onChange: (v: number) => void; step: number; min: number; max: number; unit?: string; label: string }) {
  const btn = (d: number, off: boolean) => (
    <Press label={`${label} ${d > 0 ? '늘리기' : '줄이기'}`} disabled={off} onPress={() => onChange(Math.min(max, Math.max(min, value + d)))} style={{ width: size.touch, height: size.touch, borderRadius: size.touch, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderWidth: 1, borderColor: color.line, opacity: off ? 0.4 : 1 }}>
      {d > 0 ? <Plus size={20} color={color.ink} /> : <Minus size={20} color={color.ink} />}
    </Press>
  );
  return (
    <View accessibilityLabel={`${label} ${value}${unit}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
      {btn(-step, value <= min)}
      <Text v="num" num style={{ minWidth: 72, textAlign: 'center' }}>{value}<Text v="label" c={color.inkSub}>{unit}</Text></Text>
      {btn(step, value >= max)}
    </View>
  );
}

/** 큰 분 숫자(v6): 숫자는 Fraunces 크게, '시간'·'분'은 고운바탕 작게. 예) 8시간 30분 */
export function BigMinutes({ min, size: fs = big.fontSize, c = color.inkStrong }: { min: number; size?: number; c?: string }) {
  const m = Math.max(0, Math.round(min)), h = Math.floor(m / 60), r = m % 60;
  const unit = { fontFamily: font.serif, fontSize: Math.round(fs * 0.32), letterSpacing: 0 };
  const n = (v: number) => <Text v="body" c={c} style={{ ...big, fontSize: fs, lineHeight: fs * 1.06 }}>{v}</Text>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }} accessible accessibilityLabel={formatMin(m)}>
      {h ? <>{n(h)}<Text v="body" c={c} style={[unit, { marginLeft: 3, marginRight: 8 }]}>시간</Text></> : null}
      {r || !h ? <>{n(r)}<Text v="body" c={c} style={[unit, { marginLeft: 3 }]}>분</Text></> : null}
    </View>
  );
}
const formatMin = (m: number) => (Math.floor(m / 60) ? `${Math.floor(m / 60)}시간 ` : '') + (m % 60 || !Math.floor(m / 60) ? `${m % 60}분` : '');

/** 밤 달리기 진행 선(v6 시그니처): 얇은 선 위에 지나온 만큼 굵은 선. 토끼를 얹을 땐 부모가 위치를 정한다. */
export function RunLine({ ratio, done = color.accent, rest = color.line }: { ratio: number; done?: string; rest?: string }) {
  const r = Math.min(1, Math.max(0, ratio));
  return (
    <View style={{ height: 3, justifyContent: 'center' }}>
      <View style={{ height: 1, backgroundColor: rest }} />
      <View style={{ position: 'absolute', left: 0, width: `${r * 100}%`, height: 3, borderRadius: 2, backgroundColor: done }} />
    </View>
  );
}
