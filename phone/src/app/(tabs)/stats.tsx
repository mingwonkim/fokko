import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { CalendarDays, Flame } from 'lucide-react-native';
import { Button, Card, Chip, Press, Screen, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { formatMinutes, keptDay, missionDone, streak } from '@/domain/rules';
import { useSettings } from '@/data/settings';
import { readWeek, useToday } from '@/data/usage';

function Segmented({ value, onChange }: { value: 0 | 1; onChange: (v: 0 | 1) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: color.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
      {(['화면 시간', '집중'] as const).map((t, i) => (
        <View key={t} style={{ flex: 1 }}>
          <Press onPress={() => onChange(i as 0 | 1)} label={t} style={{ height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: value === i ? color.surface : 'transparent' }}>
            <Text v="label" c={value === i ? color.ink : color.inkSub}>{t}</Text>
          </Press>
        </View>
      ))}
    </View>
  );
}

function EmptyStats() {
  return (
    <Screen>
      <Text v="title">기록</Text>
      <View style={{ alignItems: 'center', gap: space.m, paddingTop: 96 }}>
        <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <CalendarDays size={48} color={color.accent} strokeWidth={1.75} />
        </View>
        <Text v="heading" center>아직 쌓인 기록이 없어요.</Text>
        <Text v="body" c={color.inkSub} center>첫 집중을 마치면 여기에 하루가 쌓여요.</Text>
      </View>
      <Button kind="dark" title="첫 집중 시작" onPress={() => router.push('/focus')} />
    </Screen>
  );
}

export default function Stats() {
  const { empty } = useLocalSearchParams<{ empty?: string }>();
  const [tab, setTab] = useState<0 | 1>(0);
  const { limitMin } = useSettings();
  const [{ week, lastWeekAvgMin, bestStreak }] = useState(() => readWeek(limitMin));
  const missions = week.filter((d) => d.focusMin > 0 && missionDone(d.focusMin, d.usedMin)).length;
  const { apps, live } = useToday();
  const done = week.slice(0, -1);
  const kept = done.map((d) => keptDay(d.usedMin, limitMin));
  const avg = Math.round(done.reduce((s, d) => s + d.usedMin, 0) / done.length);
  const max = Math.max(tab === 0 ? 240 : 150, ...week.map((d) => (tab === 0 ? d.usedMin : d.focusMin)));
  const vals = week.map((d) => (tab === 0 ? d.usedMin : d.focusMin));
  if (empty) return <EmptyStats />;
  return (
    <Screen>
      <Text v="title">기록</Text>
      <Segmented value={tab} onChange={setTab} />

      <Card style={{ gap: space.l }}>
        <View style={{ gap: 4 }}>
          <Text v="label" c={color.inkSub}>{tab === 0 ? '하루 평균' : '이번 주 집중'}</Text>
          <Text v="title" num>{tab === 0 ? formatMinutes(avg) : formatMinutes(vals.reduce((a, b) => a + b, 0))}</Text>
          {tab === 0 && lastWeekAvgMin > avg ? <Chip tone="good" text={`지난주보다 ${formatMinutes(lastWeekAvgMin - avg)} 덜 봤어요`} /> : null}
        </View>
        <View style={{ height: 150, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          {tab === 0 ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 22 + (limitMin / max) * 128, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: color.inkFaint }} /> : null}
          {week.map((d, i) => {
            const isToday = i === week.length - 1;
            const over = tab === 0 && !isToday && !kept[i];
            const fill = isToday ? color.accentSoft : over ? color.warn : tab === 0 ? color.accent : color.good;
            return (
              <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View style={{ width: '100%', height: Math.max(6, (vals[i] / max) * 128), borderRadius: 8, backgroundColor: fill }} />
                <Text v="caption" c={isToday ? color.ink : color.inkFaint} style={isToday ? { fontWeight: '700' } : undefined}>{d.day}</Text>
              </View>
            );
          })}
        </View>
        {tab === 0 ? <Text v="caption" c={color.inkSub}>점선이 하루 한계예요. 주황 막대는 넘긴 날</Text> : null}
      </Card>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: color.warnSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Flame size={26} color={color.warn} />
        </View>
        <View style={{ flex: 1 }}>
          <Text v="heading" num>{streak(kept)}일 연속 지켰어요</Text>
          <Text v="label" c={color.inkSub}>최고 기록 {bestStreak}일 · 이번 주 미션 {missions}번 완료</Text>
        </View>
      </Card>

      <Card style={{ gap: space.m }}>
        <Text v="label" c={color.inkSub}>이번 주</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {week.map((d, i) => {
            const isToday = i === week.length - 1;
            const ok = !isToday && kept[i];
            return (
              <View key={d.day} style={{ alignItems: 'center', gap: 6 }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? color.good : isToday ? 'transparent' : color.surfaceMuted, borderWidth: isToday ? 1.5 : 0, borderStyle: 'dashed', borderColor: color.inkFaint }}>
                  {ok ? <Text v="caption" c="#fff">✓</Text> : null}
                </View>
                <Text v="caption" c={color.inkFaint}>{d.day}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      {live && apps.length ? (
        <Card style={{ gap: space.m }}>
          <Text v="label" c={color.inkSub}>오늘 많이 쓴 앱</Text>
          {apps.slice(0, 5).map((a) => (
            <View key={a.packageName} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text v="body" lines={1} style={{ flex: 1 }}>{a.label}</Text>
              <Text v="label" num c={color.inkSub}>{formatMinutes(Math.round(a.minutes))}</Text>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
