// 연속 집중(프리즈) + 하루·주 목표(분) — 옛 Fokko 성장 목표를 되살림. 숫자는 domain/records.
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Flame, Snowflake } from 'lucide-react-native';
import { Bar, Card, Chip, Press, Stepper, Text } from '@/ui/kit';
import { color, pastel, space } from '@/ui/tokens';
import { formatMinutes } from '@/domain/rules';
import { FREEZE_MAX, GOAL_LIMITS, goalProgress, streak, type Session } from '@/domain/records';
import { setGoals, useSettings } from '@/data/settings';

function GoalLine({ title, value, goal, fill, track }: { title: string; value: number; goal: number; fill: string; track: string }) {
  const done = value >= goal;
  return (
    <View style={{ gap: space.s }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text v="label" c={color.inkSub}>{title}</Text>
        <Text v="bodyStrong" num>{formatMinutes(value)}<Text v="label" c={color.inkSub}>{`  /  ${formatMinutes(goal)}`}</Text></Text>
      </View>
      <Bar ratio={value / goal} fill={done ? pastel.mint.strong : fill} track={track} h={8} />
    </View>
  );
}

export function GoalStreak() {
  const s = useSettings();
  const [edit, setEdit] = useState(false);
  const [now] = useState(() => Date.now()); // 화면을 연 시각 기준
  const log: Session[] = [...s.focusLog, ...(s.focus ? [{ start: s.focus.startedAt, end: Math.min(now, s.focus.startedAt + s.focus.plannedMin * 60_000) }] : [])];
  const days = streak(s.focusLog, s.freeze, now);
  const g = goalProgress(log, s.goals, now);
  return (
    <Card tint="butter" style={{ gap: space.l }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <Animated.View entering={ZoomIn.springify().damping(10)}>
          <Flame size={32} color={days ? color.mustard : color.iconDim} fill={days ? pastel.butter.mid : 'transparent'} strokeWidth={1.75} />
        </Animated.View>
        <View style={{ flex: 1 }}>
          <Text v="caption" c={pastel.butter.ink} style={{ fontWeight: '700' }}>연속 집중</Text>
          <Text v="hero" num>{days}<Text v="bodyStrong" c={color.inkSub}>일</Text></Text>
        </View>
        <View accessibilityLabel={`프리즈 ${s.freeze.count}개`} style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            {Array.from({ length: FREEZE_MAX }, (_, i) => <Snowflake key={i} size={20} color={i < s.freeze.count ? pastel.sky.strong : color.line} strokeWidth={2} />)}
          </View>
          <Text v="caption" c={color.inkSub}>프리즈 {s.freeze.count}</Text>
        </View>
      </View>
      <GoalLine title="오늘" value={g.day} goal={s.goals.dailyMin} fill={pastel.butter.strong} track={color.surface} />
      <GoalLine title="이번 주" value={g.week} goal={s.goals.weeklyMin} fill={pastel.butter.strong} track={color.surface} />
      {edit ? (
        <View style={{ gap: space.l, alignItems: 'center' }}>
          <Text v="caption" c={color.inkSub}>하루 목표</Text>
          <Stepper label="하루 목표" value={s.goals.dailyMin} step={5} min={GOAL_LIMITS.daily[0]} max={GOAL_LIMITS.daily[1]} onChange={(dailyMin) => setGoals({ dailyMin })} />
          <Text v="caption" c={color.inkSub}>주 목표</Text>
          <Stepper label="주 목표" value={s.goals.weeklyMin} step={25} min={GOAL_LIMITS.weekly[0]} max={GOAL_LIMITS.weekly[1]} onChange={(weeklyMin) => setGoals({ weeklyMin })} />
          <Press label="목표 고치기 닫기" onPress={() => setEdit(false)} style={{ height: 44, justifyContent: 'center' }}><Text v="label" c={color.ink} style={{ fontWeight: '700' }}>다 했어요</Text></Press>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text v="caption" c={color.inkSub} style={{ flex: 1 }}>{g.weekDone ? '주 목표를 채워 프리즈를 받았어요(최대 2개).' : '주 목표를 채우면 프리즈 1개. 빠진 하루를 메워 줘요.'}</Text>
          <Press label="목표 고치기" onPress={() => setEdit(true)}><Chip text="목표 고치기" /></Press>
        </View>
      )}
    </Card>
  );
}
