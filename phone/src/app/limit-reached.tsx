import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen } from 'lucide-react-native';
import { Button, Card, Text } from '@/ui/kit';
import { color, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { formatMinutes } from '@/domain/rules';
import { fmtTime, useSettings } from '@/data/settings';
import { lineOf } from '@/domain/motivation';

export default function LimitReached() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const { limitMin, schedules, study } = useSettings();
  const sched = reason === 'schedule';
  const inFocus = reason === 'focus';
  const focus = useSettings().focus;
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  const active = schedules.find((s) => s.on && (s.startMin < s.endMin ? now >= s.startMin && now < s.endMin : now >= s.startMin || now < s.endMin));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint.reeling, padding: space.gutter }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.l }}>
        <Mascot mood="reeling" size={180} />
        <Text v="title" center>{inFocus ? '“지금은 집중 중이야.”' : sched ? '“지금은 쉬는 시간이야.”' : '“오늘은 여기까지. 내일 또 보자.”'}</Text>
        <Text v="body" c={color.inkSub} center>{inFocus ? `집중이 끝나면 다시 열려요.${focus ? ` ${fmtTime(new Date(focus.startedAt + focus.plannedMin * 60_000).getHours() * 60 + new Date(focus.startedAt + focus.plannedMin * 60_000).getMinutes())}까지예요.` : ''}` : sched ? `${active?.name ?? '잠금 시간'}이라 잠겨 있어요.${active ? ` ${fmtTime(active.endMin)}에 다시 열려요.` : ''}` : `${formatMinutes(limitMin)}을 다 썼어요. 잠긴 앱은 자정에 다시 열려요.`}</Text>
        <Text v="label" c={color.inkSub} center>{lineOf('limit')}</Text>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, alignSelf: 'stretch' }}>
          <BookOpen size={20} color={color.good} />
          <Text v="label" style={{ flex: 1 }}>{study.length ? `공부 앱 ${study.length}개는 그대로 열려 있어요` : '공부 앱을 고르면 잠금 중에도 열려요'}</Text>
        </Card>
      </View>
      <View style={{ gap: space.s }}>
        <Button kind="dark" title={inFocus ? '집중으로 돌아가기' : '집중 시작'} onPress={() => router.replace('/focus')} />
        <Button kind="ghost" title="공부 앱 보기" onPress={() => router.replace('/study-apps')} />
      </View>
    </SafeAreaView>
  );
}
