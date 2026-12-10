import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Card, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

function TimeCell({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1, gap: 4 }}>
      <Text v="caption" c={color.inkSub}>{label}</Text>
      <Text v="title" num>{value}</Text>
    </Card>
  );
}

export default function ScheduleEdit() {
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  return (
    <Screen bottomInset={40}>
      <TopBar title="잠금 시간" onBack={() => router.back()} />
      <Card style={{ gap: 4 }}>
        <Text v="caption" c={color.inkSub}>이름</Text>
        <Text v="heading">잠자기</Text>
      </Card>
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <TimeCell label="시작" value="23:00" />
        <TimeCell label="끝" value="07:00" />
      </View>
      <Text v="label" c={color.inkSub} center>목 23:00 → 금 07:00 · 다음 날 아침까지</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {DAYS.map((d, i) => {
          const on = days.includes(i);
          return (
            <Press key={d} label={d} onPress={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])} style={{ width: 44, height: 44, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.ink : color.surface }}>
              <Text v="bodyStrong" c={on ? color.onDark : color.inkFaint}>{d}</Text>
            </Press>
          );
        })}
      </View>
      <Card tone="muted"><Text v="label" c={color.inkSub}>전화와 공부 앱은 잠금 시간에도 열려요</Text></Card>
      <Button kind="dark" title="저장" onPress={() => router.back()} />
    </Screen>
  );
}
