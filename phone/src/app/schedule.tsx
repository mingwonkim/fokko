import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { Button, Card, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space, pastel } from '@/ui/tokens';
import { fmtTime, updateSettings, useSettings, type LockSchedule } from '@/data/settings';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const STEP = 30;

function TimeCell({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const step = (d: number) => onChange((value + d + 1440) % 1440);
  return (
    <Card style={{ flex: 1, gap: 4, alignItems: 'center' }}>
      <Text v="caption" c={color.inkSub}>{label}</Text>
      <Text v="title" num>{fmtTime(value)}</Text>
      <View style={{ flexDirection: 'row', gap: space.l }}>
        <Press label={`${label} 30분 앞으로`} onPress={() => step(-STEP)}><Minus size={22} color={color.ink} /></Press>
        <Press label={`${label} 30분 뒤로`} onPress={() => step(STEP)}><Plus size={22} color={color.ink} /></Press>
      </View>
    </Card>
  );
}

export default function ScheduleEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { schedules } = useSettings();
  const found = schedules.find((s) => s.id === id);
  const [draft, setDraft] = useState<LockSchedule>(() => found ?? { id: `s${Date.now()}`, name: '새 잠금 시간', startMin: 22 * 60, endMin: 24 * 60 - STEP, days: [0, 1, 2, 3, 4, 5, 6], on: true });
  const set = (p: Partial<LockSchedule>) => setDraft({ ...draft, ...p });
  const overnight = draft.startMin > draft.endMin;
  const save = () => {
    updateSettings({ schedules: found ? schedules.map((s) => (s.id === draft.id ? draft : s)) : [...schedules, draft] });
    router.back();
  };
  return (
    <Screen bottomInset={40}>
      <TopBar title="잠금 시간" onBack={() => router.back()} />
      <Card tint="lilac" style={{ gap: 4 }}>
        <Text v="caption" c={color.inkSub}>이름</Text>
        <Text v="heading">{draft.name}</Text>
      </Card>
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <TimeCell label="시작" value={draft.startMin} onChange={(v) => set({ startMin: v })} />
        <TimeCell label="끝" value={draft.endMin} onChange={(v) => set({ endMin: v })} />
      </View>
      <Text v="label" c={color.inkSub} center>{fmtTime(draft.startMin)} → {fmtTime(draft.endMin)}{overnight ? ' · 다음 날 아침까지' : ''}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {DAYS.map((d, i) => {
          const on = draft.days.includes(i);
          return (
            <Press key={d} label={d} onPress={() => set({ days: on ? draft.days.filter((x) => x !== i) : [...draft.days, i] })} style={{ width: 44, height: 44, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? pastel.lilac.mid : color.surface, borderWidth: 1.5, borderColor: on ? pastel.lilac.strong : color.line }}>
              <Text v="bodyStrong" c={on ? color.inkStrong : color.inkSub}>{d}</Text>
            </Press>
          );
        })}
      </View>
      <Card tone="muted"><Text v="label" c={color.inkSub}>전화와 공부 앱은 잠금 시간에도 열려요</Text></Card>
      <Button kind="dark" title="저장" onPress={save} disabled={!draft.days.length || draft.startMin === draft.endMin} />
      {found ? <Button kind="ghost" title="이 잠금 시간 지우기" onPress={() => { updateSettings({ schedules: schedules.filter((s) => s.id !== draft.id) }); router.back(); }} /> : null}
    </Screen>
  );
}
