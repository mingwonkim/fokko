import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from '@/ui/kit';
import { color, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { PEEKS_PER_DAY } from '@/domain/rules';
import { peeksUsed } from '@/data/fake';

const BREATH_MS = 4000;

export default function Intervene() {
  const [phase, setPhase] = useState<'breathe' | 'ask'>('breathe');
  const [inhale, setInhale] = useState(true);
  const scale = useSharedValue(0.72);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!reduce) scale.value = withRepeat(withSequence(withTiming(1, { duration: BREATH_MS, easing: Easing.inOut(Easing.sin) }), withTiming(0.72, { duration: BREATH_MS, easing: Easing.inOut(Easing.sin) })), 1);
    const t1 = setTimeout(() => setInhale(false), BREATH_MS);
    const t2 = setTimeout(() => setPhase('ask'), BREATH_MS * 2);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [reduce, scale]);

  const ring = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const left = PEEKS_PER_DAY - peeksUsed;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint.calm, padding: space.gutter }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl }}>
        <View style={{ width: 280, height: 280, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: color.surface, opacity: 0.8 }, ring]} />
          <View style={{ zIndex: 1 }}><Mascot mood={phase === 'ask' ? 'ask' : 'calm'} size={150} /></View>
        </View>
        {phase === 'breathe' ? (
          <Animated.View key={String(inhale)} entering={FadeIn.duration(400)} style={{ alignItems: 'center', gap: 6 }}>
            <Text v="title">{inhale ? '들이쉬고,' : '천천히 내쉬자.'}</Text>
            <Text v="label" c={color.inkSub}>인스타그램 열기 전에 숨 한 번</Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(400)} style={{ alignItems: 'center', gap: 6 }}>
            <Text v="title" center>지금 꼭 열어야 해?</Text>
            <Text v="label" c={color.inkSub} center>오늘 {left}번 더 잠깐 열 수 있어요</Text>
          </Animated.View>
        )}
      </View>
      {phase === 'ask' ? (
        <Animated.View entering={FadeIn.delay(200)} style={{ gap: space.s, paddingBottom: space.l }}>
          <Button kind="dark" title="그만둘래" onPress={() => router.back()} />
          <Button kind="ghost" title="15분만 열기" onPress={() => router.back()} />
        </Animated.View>
      ) : <View style={{ height: 128 }} />}
    </SafeAreaView>
  );
}
