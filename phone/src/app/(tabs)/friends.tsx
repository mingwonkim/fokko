import { View } from 'react-native';
import { ChevronRight, Swords, Trophy } from 'lucide-react-native';
import { Bar, Card, Row, Screen, Text } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';

export default function Friends() {
  return (
    <Screen>
      <Text v="title">친구</Text>
      <Card style={{ alignItems: 'center', gap: space.s }}>
        <Mascot mood="praise" size={120} />
        <Text v="heading">꾸준한 탐험가</Text>
        <Text v="label" c={color.inkSub}>다음 칭호까지 120분</Text>
        <View style={{ alignSelf: 'stretch', marginTop: space.s }}><Bar ratio={0.62} fill={color.good} /></View>
      </Card>
      <Card style={{ paddingVertical: space.s }}>
        <Row left={<Trophy size={22} color={color.warn} />} title="이번 주 리그" sub="12명 중 4등" right={<ChevronRight size={18} color={color.inkFaint} />} />
        <Row left={<Swords size={22} color={color.accent} />} title="1:1 대결" sub="친구를 초대해 같이 집중해요" right={<ChevronRight size={18} color={color.inkFaint} />} last />
      </Card>
    </Screen>
  );
}
