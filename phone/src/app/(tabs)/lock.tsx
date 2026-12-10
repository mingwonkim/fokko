import { router } from 'expo-router';
import { View } from 'react-native';
import { BookOpen, ChevronRight, Hourglass, Plus, Timer } from 'lucide-react-native';
import { AppIcon, Card, Chip, Press, Row, Screen, Section, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { formatMinutes } from '@/domain/rules';
import { allApps, limitMin, lockedApps, schedules, studyAppIds } from '@/data/fake';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

function DayStrip({ start, end }: { start: string; end: string }) {
  // 하루 24칸 막대에 잠금 구간 표시(자정 넘김 포함)
  const toH = (t: string) => Number(t.slice(0, 2)) + Number(t.slice(3)) / 60;
  const s = toH(start), e = toH(end);
  const segs = s < e ? [[s, e]] : [[s, 24], [0, e]];
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: color.surfaceMuted, overflow: 'hidden' }}>
      {segs.map(([a, b], i) => <View key={i} style={{ position: 'absolute', left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%`, top: 0, bottom: 0, backgroundColor: color.accent }} />)}
    </View>
  );
}

export default function LockTab() {
  const study = allApps.filter((a) => studyAppIds.includes(a.id));
  return (
    <Screen>
      <Text v="title">잠금</Text>

      <Press onPress={() => router.push('/limit')} label="하루 한계 바꾸기">
        <Card style={{ gap: space.s }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
            <Hourglass size={18} color={color.inkSub} />
            <Text v="label" c={color.inkSub} style={{ flex: 1 }}>하루 한계</Text>
            <ChevronRight size={18} color={color.inkFaint} />
          </View>
          <Text v="title" num>{formatMinutes(limitMin)}</Text>
          <Text v="label" c={color.inkSub}>넘으면 자정까지 잠긴 앱이 안 열려요</Text>
        </Card>
      </Press>

      <Section title="잠금 시간" action={<Press onPress={() => router.push('/schedule')} label="잠금 시간 추가"><Plus size={22} color={color.ink} /></Press>}>
        {schedules.map((s) => (
          <Press key={s.id} onPress={() => router.push('/schedule')} label={s.name}>
            <Card style={{ gap: space.m }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Text v="bodyStrong">{s.name}</Text>
                <Text v="label" num c={color.inkSub}>{s.start} → {s.end}</Text>
              </View>
              <DayStrip start={s.start} end={s.end} />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {DAYS.map((d, i) => (
                  <View key={d} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: s.days.includes(i) ? color.ink : color.surfaceMuted }}>
                    <Text v="caption" c={s.days.includes(i) ? color.onDark : color.inkFaint}>{d}</Text>
                  </View>
                ))}
              </View>
            </Card>
          </Press>
        ))}
        <Press onPress={() => router.push('/schedule')} label="잠금 시간 추가">
          <View style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.line, borderRadius: radius.l, padding: space.xl }}>
            <Text v="label" c={color.inkFaint}>예: 시험 전날 밤 10시부터 잠그기</Text>
          </View>
        </Press>
      </Section>

      <Section title="잠글 앱">
        <Card style={{ paddingVertical: space.s }}>
          <Row title={`${lockedApps.length}개`} sub="한계·잠금 시간에 막혀요" left={<View style={{ flexDirection: 'row' }}>{lockedApps.map((a, i) => <View key={a.id} style={{ marginLeft: i ? -10 : 0 }}><AppIcon glyph={a.glyph} bg={a.color} s={32} /></View>)}</View>} right={<ChevronRight size={18} color={color.inkFaint} />} last />
        </Card>
      </Section>

      <Section title="공부 앱">
        <Press onPress={() => router.push('/study-apps')} label="공부 앱 고르기">
          <Card style={{ gap: space.m }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              <BookOpen size={18} color={color.good} />
              <Text v="label" c={color.inkSub} style={{ flex: 1 }}>시간도 안 세고, 잠그지도 않아요</Text>
              <ChevronRight size={18} color={color.inkFaint} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {study.map((a) => <Chip key={a.id} text={a.name} tone="good" />)}
            </View>
          </Card>
        </Press>
      </Section>

      <Card tone="muted" style={{ flexDirection: 'row', gap: space.m, alignItems: 'center' }}>
        <Timer size={20} color={color.inkSub} />
        <Text v="label" c={color.inkSub} style={{ flex: 1 }}>집중 타이머가 도는 동안엔 잠글 앱이 모두 잠겨요</Text>
      </Card>
    </Screen>
  );
}
