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
import { rescheduleMotivation } from '@/data/notify';

const STEP = 15;
const BTN = { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' } as const;

function TimeCell({ label, value, onChange, dim }: { label: string; value: number; onChange: (v: number) => void; dim: boolean }) {
  const step = (d: number) => onChange((value + d + 1440) % 1440);
  return (
    <Card style={{ flex: 1, gap: 4, alignItems: 'center', opacity: dim ? 0.5 : 1 }}>
      <Text v="caption" c={color.inkSub}>{label}</Text>
      <Text v="title" num>{fmtTime(value)}</Text>
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <Press label={`${label} 15분 앞으로`} onPress={() => step(-STEP)} style={BTN}><Minus size={22} color={color.ink} /></Press>
        <Press label={`${label} 15분 뒤로`} onPress={() => step(STEP)} style={BTN}><Plus size={22} color={color.ink} /></Press>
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
        </View>
      </View>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="bodyStrong">잠 준비 잠금</Text>
          <Text v="label" c={color.inkSub}>잠들기 {WIND_DOWN_MIN}분 전부터 아침까지 고른 앱을 잠가요</Text>
        </View>
        <Switch accessibilityLabel="잠 준비 잠금" value={sleep.on} onValueChange={(on) => { updateSleep({ on }); rescheduleMotivation(); }} trackColor={{ true: color.accent, false: color.line }} thumbColor={color.surface} />
      </Card>

      <View style={{ flexDirection: 'row', gap: space.m }}>
        <TimeCell dim={!sleep.on} label="잠들 시각" value={sleep.bedMin} onChange={(bedMin) => { updateSleep({ bedMin }); rescheduleMotivation(); }} />
        <TimeCell dim={!sleep.on} label="일어날 시각" value={sleep.wakeMin} onChange={(wakeMin) => updateSleep({ wakeMin })} />
      </View>
      <Text v="label" c={sleep.on ? color.ink : color.inkFaint} center num>
        {fmtTime(w.startMin)} 잠 준비 → {fmtTime(sleep.bedMin)} 취침 → {fmtTime(w.endMin)} 풀림
      </Text>

      <SleepWeek />

      <Card tone="muted" style={{ gap: space.s }}>
        <Text v="label" c={color.inkSub}>전화·알람·공부 앱은 계속 열려요.</Text>
      </Card>
    </Screen>
  );
}
