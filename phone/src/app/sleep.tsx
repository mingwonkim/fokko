// 잠 지키기 모드(evidence-review 1절): 목표 취침·기상, 취침 60분 전부터 기상까지 잠금(잠금 시간 'sleep' 재사용).
import { router } from 'expo-router';
import { Switch, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { Card, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { sleepLockWindow, WIND_DOWN_MIN } from '@/domain/habits';
import { fmtTime, updateSleep, useSettings } from '@/data/settings';
import { SleepWeek } from '@/ui/SleepWeek';
import { lineOf } from '@/domain/motivation';
import { rescheduleMotivation } from '@/data/notify';

const STEP = 15;

function TimeCell({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const step = (d: number) => onChange((value + d + 1440) % 1440);
  return (
    <Card style={{ flex: 1, gap: 4, alignItems: 'center' }}>
      <Text v="caption" c={color.inkSub}>{label}</Text>
      <Text v="title" num>{fmtTime(value)}</Text>
      <View style={{ flexDirection: 'row', gap: space.xl }}>
        <Press label={`${label} 15분 앞으로`} onPress={() => step(-STEP)}><Minus size={22} color={color.ink} /></Press>
        <Press label={`${label} 15분 뒤로`} onPress={() => step(STEP)}><Plus size={22} color={color.ink} /></Press>
      </View>
    </Card>
  );
}

export default function SleepScreen() {
  const { sleep } = useSettings();
  const w = sleepLockWindow(sleep.bedMin, sleep.wakeMin);
  return (
    <Screen bottomInset={40}>
      <TopBar title="잠 지키기" onBack={() => router.back()} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
        <Mascot mood="sleepy" size={76} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text v="heading">자기 전 한 시간은{'\n'}폰을 내려놓아요</Text>
          <Text v="label" c={color.inkSub}>{lineOf('night')}</Text>
        </View>
      </View>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="bodyStrong">잠 준비 잠금</Text>
          <Text v="label" c={color.inkSub}>취침 {WIND_DOWN_MIN}분 전부터 아침까지 잠글 앱이 잠겨요</Text>
        </View>
        <Switch accessibilityLabel="잠 지키기 켜기" value={sleep.on} onValueChange={(on) => { updateSleep({ on }); rescheduleMotivation(); }} trackColor={{ true: color.accent, false: color.line }} thumbColor={color.surface} />
      </Card>

      <View style={{ flexDirection: 'row', gap: space.m }}>
        <TimeCell label="잠들 시각" value={sleep.bedMin} onChange={(bedMin) => { updateSleep({ bedMin }); rescheduleMotivation(); }} />
        <TimeCell label="일어날 시각" value={sleep.wakeMin} onChange={(wakeMin) => updateSleep({ wakeMin })} />
      </View>
      <Text v="label" c={sleep.on ? color.ink : color.inkFaint} center num>
        {fmtTime(w.startMin)} 잠 준비 → {fmtTime(sleep.bedMin)} 취침 → {fmtTime(w.endMin)} 풀림
      </Text>

      <SleepWeek />

      <Card tone="muted" style={{ gap: space.s }}>
        <Text v="label" c={color.inkSub}>전화·알람·공부 앱은 잠 준비 중에도 열려요. 잠든 시간은 폰으로 정확히 잴 수 없어서 보여 주지 않아요.</Text>
        <Text v="caption" c={color.inkFaint}>연구에서 자기 전 폰 사용은 잠이 모자란 것과 관련이 있었어요(관찰 연구). 화면 색을 바꾸기보다 폰을 내려놓는 쪽에 맞췄어요.</Text>
      </Card>
    </Screen>
  );
}
