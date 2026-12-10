import { router } from 'expo-router';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { Button, Chip, IconButton, Text } from '@/ui/kit';
import { color, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { nowTask } from '@/data/fake';

const R = 130, W = 18, C = 2 * Math.PI * R;

export default function Focus() {
  const p = 0.36;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint.focus, padding: space.gutter }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Chip tone="good" text="잠글 앱 4개 잠김" />
        <IconButton label="닫기" onPress={() => router.back()}><X size={20} color={color.ink} /></IconButton>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl }}>
        <View style={{ width: 2 * (R + W), height: 2 * (R + W), alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={2 * (R + W)} height={2 * (R + W)} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={R + W} cy={R + W} r={R} stroke={color.surface} strokeWidth={W} fill="none" />
            <Circle cx={R + W} cy={R + W} r={R} stroke={color.good} strokeWidth={W} fill="none" strokeLinecap="round" strokeDasharray={`${C * p} ${C}`} />
          </Svg>
          <Mascot mood="focus" size={170} />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text v="hero" num>16:02</Text>
          <Text v="label" c={color.inkSub}>{nowTask}</Text>
        </View>
      </View>
      <Button kind="ghost" title="비상 탈출" onPress={() => router.back()} />
    </SafeAreaView>
  );
}
