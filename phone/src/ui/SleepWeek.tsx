// 잠 지키기 주간 요약: 밤마다 취침 뒤 폰 사용 분 + 아침 기상 기록(목표 ±30분). 수면 시간은 폰으로 못 재서 보이지 않는다.
import { useState } from 'react';
import { View } from 'react-native';
import { Card, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { formatMinutes } from '@/domain/rules';
import { WAKE_OK_MIN, wakeWeek } from '@/domain/habits';
import { fmtTime, useSettings } from '@/data/settings';
import { readNights } from '@/data/sleep';

export function SleepWeek() {
  const { sleep, wakeLog } = useSettings();
  const [nights] = useState(() => readNights(sleep));
  const wake = wakeWeek(wakeLog, sleep.wakeMin);
  const max = Math.max(30, ...(nights ?? []).map((n) => n.min));
  const total = (nights ?? []).reduce((a, n) => a + n.min, 0);
  return (
    <Card style={{ gap: space.xl }}>
      <View style={{ gap: space.m }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text v="label" c={color.inkSub}>{fmtTime(sleep.bedMin)} 넘어서 쓴 폰</Text>
          {nights ? <Text v="bodyStrong" num>7일 {formatMinutes(total)}</Text> : null}
        </View>
        {nights ? (
          <View style={{ height: 96, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            {nights.map((n, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <Text v="caption" num c={n.min ? color.ink : color.inkFaint}>{n.min ? n.min : '0'}</Text>
                <View style={{ width: '100%', height: Math.max(4, (n.min / max) * 56), borderRadius: 6, backgroundColor: n.min ? color.warn : color.goodSoft }} />
                <Text v="caption" c={color.inkFaint}>{n.label}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text v="label" c={color.inkFaint}>이 폰에서는 아직 밤 사용 시간을 잴 수 없어요.</Text>
        )}
      </View>

      <View style={{ height: 1, backgroundColor: color.line }} />

      <View style={{ gap: space.m }}>
        <Text v="label" c={color.inkSub}>일어난 시각 · 목표 {fmtTime(sleep.wakeMin)} ±{WAKE_OK_MIN}분</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {wake.days.map((d, i) => (
            <View key={i} style={{ alignItems: 'center', gap: 6, width: 40 }}>
              <View style={{ width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: d.ok ? color.good : d.min != null ? color.warnSoft : color.surfaceMuted }}>
                {d.ok ? <Text v="caption" c={color.onAccent}>✓</Text> : null}
              </View>
              <Text v="caption" num c={d.min != null ? color.ink : color.inkFaint}>{d.min != null ? fmtTime(d.min) : d.label}</Text>
            </View>
          ))}
        </View>
        <Text v="caption" c={color.inkSub}>
          {wake.logged ? `목표 근처에 일어난 날 ${wake.okDays}일 · 평균 ${wake.avgDiff}분 차이` : '아침에 ‘일어났어요’를 한 번 누르면 여기에 쌓여요.'}
        </Text>
      </View>
    </Card>
  );
}
