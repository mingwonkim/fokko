import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen, ChevronRight } from 'lucide-react-native';
import { Button, Card, Press, Text } from '@/ui/kit';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { color, radius, space, type, pastel } from '@/ui/tokens';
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
    <SafeAreaView style={{ flex: 1, backgroundColor: pastel.lilac.bg, padding: space.gutter }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.xxl }}>
        <Animated.View entering={ZoomIn.springify().damping(12)} style={{ alignItems: 'center' }}>
          <Mascot mood="reeling" size={160} />
        </Animated.View>
        <View style={{ alignItems: 'center', gap: space.m }}>
          <Text v="label" c={color.inkSub} center>{inFocus ? '“지금은 집중 중이야.”' : sched ? '“지금은 쉬는 시간이야.”' : '“오늘은 여기까지. 내일 또 보자.”'}</Text>
          <Text v="heading" center style={{ ...type.heading, fontSize: 24, lineHeight: 34 }}>{lineOf('limit').split(/(?<=[.!?])\s+/).join('\n')}</Text>
          <Text v="caption" c={color.inkFaint} center>{inFocus ? `집중이 끝나면 다시 열려요.${focus ? ` ${fmtTime(new Date(focus.startedAt + focus.plannedMin * 60_000).getHours() * 60 + new Date(focus.startedAt + focus.plannedMin * 60_000).getMinutes())}까지예요.` : ''}` : sched ? `${active?.name ?? '잠금 시간'}이라 잠겨 있어요.${active ? ` ${fmtTime(active.endMin)}에 다시 열려요.` : ''}` : `${formatMinutes(limitMin)}을 다 썼어요. 잠긴 앱은 자정에 다시 열려요.`}</Text>
        </View>
      </View>
      <View style={{ gap: space.m }}>
        <Press label="공부 앱 보기" onPress={() => router.replace('/study-apps')}>
          <Card tint="mint" style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.l, borderRadius: radius.btn }}>
            <BookOpen size={20} color={pastel.mint.ink} strokeWidth={1.75} />
            <Text v="label" style={{ flex: 1 }}>{study.length ? `공부 앱 ${study.length}개는 그대로 열려 있어요` : '공부 앱을 고르면 잠금 중에도 열려요'}</Text>
            <ChevronRight size={18} color={color.iconDim} />
          </Card>
        </Press>
        <Button kind="primary" title={inFocus ? '집중으로 돌아가기' : '집중 시작'} onPress={() => router.replace('/focus')} />
      </View>
    </SafeAreaView>
  );
}
