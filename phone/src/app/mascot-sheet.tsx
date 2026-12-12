// 개발용: 마스코트 상태 한눈에(검토·스크린샷).
import { View } from 'react-native';
import { Screen, Text } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { Mascot, type Mood } from '@/mascot/Mascot';

const ROWS: [Mood, string][] = [['focus', '집중'], ['proud', '당당'], ['clear', '탱탱'], ['wobbly', '살짝 어질'], ['dizzy', '뱅글'], ['reeling', '휘청'], ['praise', '칭찬'], ['ask', '묻기'], ['worry', '걱정'], ['yawn', '졸림']];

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
