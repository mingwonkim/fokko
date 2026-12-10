// 개발용: 마스코트 상태 한눈에(검토·스크린샷).
import { View } from 'react-native';
import { Screen, Text } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { Mascot, type Mood } from '@/mascot/Mascot';

const ROWS: [Mood, string][] = [['clear', '탱탱'], ['calm', '말랑'], ['sleepy', '쭈글'], ['tired', '흐물'], ['asleep', '녹음'], ['focus', '집중(회복)'], ['ask', '묻기'], ['praise', '칭찬'], ['worry', '걱정']];

export default function MascotSheet() {
  return (
    <Screen>
      <Text v="title">마스코트 상태</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {ROWS.map(([m, t]) => (
          <View key={m} style={{ width: 110, alignItems: 'center', backgroundColor: color.surface, borderRadius: 16, paddingVertical: 8 }}>
            <Mascot mood={m} size={100} breathe={false} />
            <Text v="label">{t}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}
