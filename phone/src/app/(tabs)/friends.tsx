import { View } from 'react-native';
import { Award, BookMarked, ChevronRight } from 'lucide-react-native';
import { Bar, Card, Row, Screen, Text } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';

// 도감: 나만 보는 성장 기록(12/12 혼자 쓰는 앱 — 리그·대결·순위·공유 없음).
export default function Friends() {
  return (
    <Screen>
      <Text v="title">도감</Text>
      <Card style={{ alignItems: 'center', gap: space.s }}>
        <Mascot mood="praise" size={120} />
        <Text v="heading">꾸준한 탐험가</Text>
        <Text v="label" c={color.inkSub}>다음 칭호까지 120분</Text>
        <View style={{ alignSelf: 'stretch', marginTop: space.s }}><Bar ratio={0.62} fill={color.good} /></View>
      </Card>
      <Card style={{ paddingVertical: space.s }}>
        <Row left={<Award size={22} color={color.ink} strokeWidth={1.75} />} title="모은 칭호" sub="집중할수록 하나씩 열려요" right={<ChevronRight size={18} color={color.inkFaint} />} />
        <Row left={<BookMarked size={22} color={color.inkSub} />} title="예전 Fokko 친구들" sub="기존 친구들은 도감에 남아 있어요" right={<ChevronRight size={18} color={color.inkFaint} />} last />
      </Card>
    </Screen>
  );
}
