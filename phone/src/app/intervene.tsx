import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { TextInput, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Aura, Backdrop, Button, Text } from '@/ui/kit';
import { color, radius, space, stateTint, type } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { PEEKS_PER_DAY } from '@/domain/rules';
import { peeksUsed } from '@/data/fake';

const BREATH_MS = 4000;
const LAST_CODE = '4817'; // 가짜 데이터: 실제로는 열 때마다 새로 뽑는다

export default function Intervene() {
  const { last } = useLocalSearchParams<{ last?: string }>();
  const [phase, setPhase] = useState<'breathe' | 'ask'>('breathe');
  const [code, setCode] = useState('');
  const [inhale, setInhale] = useState(true);
  const scale = useSharedValue(0.82);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!reduce) scale.value = withRepeat(withSequence(withTiming(1, { duration: BREATH_MS, easing: Easing.inOut(Easing.sin) }), withTiming(0.82, { duration: BREATH_MS, easing: Easing.inOut(Easing.sin) })), 1);
    const t1 = setTimeout(() => setInhale(false), BREATH_MS);
    const t2 = setTimeout(() => setPhase('ask'), BREATH_MS * 2);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [reduce, scale]);

  const ring = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const left = PEEKS_PER_DAY - peeksUsed;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint.wobbly, padding: space.gutter }}>
      <Backdrop />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl, paddingTop: space.xxxl }}>
        {/* 숨 원(설계서 5절: .82↔1, 4초씩): 남색 빛 + 얇은 테두리. 빨강은 쓰지 않는다 */}
        <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: 240, height: 240, borderRadius: 120, borderWidth: 3, borderColor: color.inkFaint, alignItems: 'center', justifyContent: 'center' }, ring]}>
            <Aura size={240} tint={color.bokeh} strength={0.55} />
          </Animated.View>
          <View style={{ zIndex: 1 }}><Mascot mood={phase === 'ask' ? 'ask' : 'wobbly'} size={144} /></View>
        </View>
        {phase === 'breathe' ? (
          <Animated.View key={String(inhale)} entering={FadeIn.duration(400)} style={{ alignItems: 'center', gap: 6 }}>
            <Text v="title">{inhale ? '들이쉬고,' : '천천히 내쉬자.'}</Text>
            <Text v="label" c={color.inkSub}>인스타그램 열기 전에 숨 한 번</Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(400)} style={{ alignItems: 'center', gap: 6 }}>
            <Text v="title" center>지금 꼭 열어야 해?</Text>
            <Text v="label" c={color.inkSub} center>{last ? '마지막 열기예요. 숫자를 한 번 따라 적어요.' : `오늘 ${left}번 더 잠깐 열 수 있어요`}</Text>
            {last ? (
              <View style={{ alignItems: 'center', gap: space.m, marginTop: space.l }}>
                <Text v="title" num style={{ letterSpacing: 12 }}>{LAST_CODE}</Text>
                <TextInput value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4} placeholder="····" placeholderTextColor={color.inkFaint} accessibilityLabel="숫자 따라 적기" style={{ ...type.title, width: 200, height: 56, textAlign: 'center', letterSpacing: 12, backgroundColor: color.surface, borderRadius: radius.s, color: color.ink }} />
              </View>
            ) : null}
          </Animated.View>
        )}
      </View>
      {phase === 'ask' ? (
        <Animated.View entering={FadeInDown.springify().damping(14)} style={{ gap: space.s, paddingBottom: space.l }}>
          <Button kind="dark" title="그만둘래" onPress={() => router.back()} />
          <Button kind="ghost" title="15분만 열기" disabled={!!last && code !== LAST_CODE} onPress={() => router.back()} />
        </Animated.View>
      ) : <View style={{ height: 128 }} />}
    </SafeAreaView>
  );
}
