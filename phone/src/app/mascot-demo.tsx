// 개발용: 폰을 쓸수록 어지러워지고, 집중하면 다시 또렷해지는 흐름(GIF 녹화용).
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bar, Text } from '@/ui/kit';
import { color, space, stateTint } from '@/ui/tokens';
import { Mascot, type Mood } from '@/mascot/Mascot';

const SEQ: [Mood, string, number][] = [
  ['clear', '탱탱 — 아침', 0.2], ['wobbly', '살짝 어질 — 반 썼어', 0.55], ['dizzy', '뱅글 — 쇼츠 보는 중', 0.8],
  ['reeling', '휘청 — 한계 다 왔어', 1], ['focus', '집중 25분… 다시 또렷해지는 중', 1], ['praise', '칭찬! 집중이 더 길어', 1],
];

export default function MascotDemo() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % SEQ.length), 1500); return () => clearInterval(t); }, []);
  const [mood, label, r] = SEQ[i];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint[mood === 'focus' ? 'focus' : (mood as keyof typeof stateTint)], padding: space.gutter, justifyContent: 'center', gap: space.xxl }}>
      <View style={{ alignItems: 'center' }}><Mascot mood={mood} size={260} /></View>
      <Text v="heading" center>{label}</Text>
      <View style={{ gap: space.s }}>
        <Text v="label" c={color.inkSub}>오늘 쓴 시간</Text>
        <Bar ratio={r} />
      </View>
    </SafeAreaView>
  );
}
