import { router } from 'expo-router';
import { View } from 'react-native';
import { Moon, Play, Settings } from 'lucide-react-native';
import { Bar, Card, Chip, IconButton, Press, Screen, Text } from '@/ui/kit';
import { color, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { countedMinutes, excludedMinutes, formatMinutes, mascotState, remainingMinutes } from '@/domain/rules';
import { limitMin, nowTask, schedules, today } from '@/data/fake';

const LINES = { clear: '오늘 좋다. 이대로 가자', calm: '반 정도 썼어. 아직 여유 있어', sleepy: '조금 쉬어 갈까?', tired: '거의 다 왔어', asleep: '오늘은 여기까지. 내일 또 보자', focus: '집중 중이야' } as const;

export default function Today() {
  const used = countedMinutes(today);
  const state = mascotState(used, limitMin);
  const left = remainingMinutes(today, limitMin);
  return (
    <Screen bg={stateTint[state]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text v="label" c={color.inkSub}>12월 10일 목요일</Text>
        <IconButton label="설정" onPress={() => router.push('/nudge-settings')}><Settings size={20} color={color.ink} /></IconButton>
      </View>

      <View style={{ alignItems: 'center', gap: space.s, paddingVertical: space.s }}>
        <View style={{ backgroundColor: color.surface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16 }}>
          <Text v="label">{LINES[state]}</Text>
        </View>
        <Mascot mood={state} size={168} />
      </View>

      <Card>
        <Text v="label" c={color.inkSub}>오늘 남은 시간</Text>
        <Text v="hero" num>{formatMinutes(left)}</Text>
        <View style={{ height: space.m }} />
        <Bar ratio={used / limitMin} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s }}>
          <Text v="caption" c={color.inkSub}>{formatMinutes(used)} 씀</Text>
          <Text v="caption" c={color.inkSub}>한계 {formatMinutes(limitMin)}</Text>
        </View>
        <View style={{ marginTop: space.m }}>
          <Chip tone="good" text={`집중·공부 앱 ${formatMinutes(excludedMinutes(today) - today.callMin)}은 계산에서 빠졌어요`} />
        </View>
      </Card>

      <Press onPress={() => router.push('/focus')} label="집중 시작">
        <Card tone="dark" style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Play size={22} color="#fff" fill="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text v="caption" c={color.inkFaint}>지금 할 일</Text>
            <Text v="bodyStrong" c={color.onDark} lines={1}>{nowTask}</Text>
          </View>
          <Text v="label" c={color.onDark}>25분</Text>
        </Card>
      </Press>

      <Card tone="muted" style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <Moon size={20} color={color.inkSub} />
        <Text v="label" c={color.inkSub} style={{ flex: 1 }}>{schedules[0].start}부터 {schedules[0].name} 잠금 · 공부 앱은 열려요</Text>
      </Card>
    </Screen>
  );
}
