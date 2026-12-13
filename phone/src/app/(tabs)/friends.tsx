import { View } from 'react-native';
import { Award, BookMarked, ChevronRight } from 'lucide-react-native';
import { Bar, Card, Row, Screen, Text } from '@/ui/kit';
import { color, pastel, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { RabbitDex } from '@/ui/RabbitDex';

const EARNED = [pastel.butter, pastel.mint, pastel.sky] as const; // 모은 칭호 칸 색(돌려 씀)

// 칭호(시안 값): 집중할수록 하나씩 열린다. 잠긴 칸은 흐리게.
const TITLES = [
  { t: '첫 집중', on: true }, { t: '꾸준한 탐험가', on: true }, { t: '주 3회', on: true },
  { t: '한계 지킴', on: false }, { t: '밤 지킴이', on: false }, { t: '깊은 집중', on: false },
];

// 도감: 나만 보는 성장 기록(12/12 혼자 쓰는 앱 — 리그·대결·순위·공유 없음).
export default function Friends() {
  return (
    <Screen sky={pastel.sky.edge}>
      <Text v="title" style={{ paddingTop: space.l }}>도감</Text>
      <View style={{ alignItems: 'center', gap: space.s, paddingVertical: space.s }}>
        <Mascot mood="praise" size={220} />
        <Text v="title" style={{ marginTop: space.l }}>꾸준한 탐험가</Text>
        <View style={{ width: 200 }}><Bar ratio={0.62} fill={pastel.butter.strong} track={pastel.butter.edge} h={8} /></View>
        <Text v="caption" c={color.inkSub}>다음 칭호까지 120분</Text>
      </View>
      <View style={{ gap: space.m }}>
        <Text v="caption" c={color.inkFaint}>모은 칭호 3 / {TITLES.length}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
          {TITLES.map((x, i) => (
            <View key={x.t} accessibilityLabel={`${x.t}${x.on ? '' : ' · 아직 잠김'}`} style={{ width: '30.5%', aspectRatio: 1, borderRadius: radius.m, backgroundColor: x.on ? EARNED[i % 3].bg : color.surface, borderWidth: 1, borderColor: x.on ? EARNED[i % 3].edge : color.line, borderBottomWidth: 3, borderBottomColor: x.on ? EARNED[i % 3].edge : color.edge, alignItems: 'center', justifyContent: 'center', gap: space.s, padding: space.s, opacity: x.on ? 1 : 0.6 }}>
              <Award size={28} color={x.on ? EARNED[i % 3].ink : color.iconDim} strokeWidth={1.75} />
              <Text v="caption" c={x.on ? EARNED[i % 3].ink : color.inkSub} center style={x.on ? { fontWeight: '700' } : undefined}>{x.t}</Text>
            </View>
          ))}
        </View>
      </View>
      <RabbitDex />
      <Card tint="lilac" style={{ paddingVertical: space.xs }}>
        <Row left={<BookMarked size={22} color={pastel.lilac.ink} strokeWidth={1.75} />} title="예전 Fokko 친구들" sub="기존 친구들은 도감에 남아 있어요" right={<ChevronRight size={18} color={color.iconDim} />} last />
      </Card>
    </Screen>
  );
}
