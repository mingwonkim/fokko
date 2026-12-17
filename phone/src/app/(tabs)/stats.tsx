import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { CalendarDays, Check, ChevronRight, Minus, Moon, Plus } from 'lucide-react-native';
import { BigMinutes, Button, Card, Press, RunLine, Screen, Text } from '@/ui/kit';
import { Mascot } from '@/mascot/Mascot';
import { color, radius, space } from '@/ui/tokens';
import { formatMinutes, keptDay, missionDone } from '@/domain/rules';
import { focusWeekDots, GOAL_MAX, GOAL_MIN } from '@/domain/habits';
import { setGoalTarget, settleStreak, settleWeeklyGoal, useSettings } from '@/data/settings';
import { SleepWeek } from '@/ui/SleepWeek';
import { GoalStreak } from '@/ui/GoalStreak';
import { readWeek, useToday } from '@/data/usage';
import { iosScreenTime, isAuthorized } from '@/data/screentime';
import { UsageReport } from '@/ui/UsageReport';

function Segmented({ value, onChange }: { value: 0 | 1; onChange: (v: 0 | 1) => void }) {
  // v6: 알약 대신 글자 + 남색 밑줄, 아래 1px 선
  return (
    <View style={{ flexDirection: 'row', gap: space.xl, borderBottomWidth: 1, borderBottomColor: color.line }}>
      {(['화면 시간', '집중'] as const).map((t, i) => (
        <Press key={t} onPress={() => onChange(i as 0 | 1)} label={t} style={{ height: 44, justifyContent: 'center', borderBottomWidth: 2, marginBottom: -1, borderBottomColor: value === i ? color.accent : 'transparent' }}>
          <Text v="label" c={value === i ? color.ink : color.inkSub} style={value === i ? { fontWeight: '600' } : undefined}>{t}</Text>
        </Press>
      ))}
    </View>
  );
}

function EmptyStats() {
  return (
    <Screen>
      <Text v="title">기록</Text>
      <View style={{ alignItems: 'center', gap: space.m, paddingTop: 96 }}>
        <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' }}>
          <CalendarDays size={48} color={color.inkSub} strokeWidth={1.75} />
        </View>
        <Text v="heading" center>아직 쌓인 기록이 없어요.</Text>
        <Text v="body" c={color.inkSub} center>첫 집중을 마치면 여기에 하루가 쌓여요.</Text>
      </View>
      <Button kind="dark" title="첫 집중 시작" onPress={() => router.push('/focus')} />
    </Screen>
  );
}

const WEEK = ['월', '화', '수', '목', '금', '토', '일'];

/** 주 N회 집중(evidence 12절): 연속 일수 대신. 하루 빠져도 0으로 돌아가지 않고, 지난주 못 채우면 목표가 한 칸 내려간다. */
function GoalCard({ target, lowered, dots, sub }: { target: number; lowered: boolean; dots: boolean[]; sub: string }) {
  const done = dots.filter(Boolean).length;
  const step = (d: number) => setGoalTarget(Math.min(GOAL_MAX, Math.max(GOAL_MIN, target + d)));
  return (
    <Card style={{ gap: space.l }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.m }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="caption" c={color.inkSub}>이번 주 집중 · 목표 횟수는 −/+ 로</Text>
          <Text v="hero" num>{done}<Text v="bodyStrong" c={color.inkFaint}> / {target}회</Text></Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Press label="목표 한 번 줄이기" onPress={() => step(-1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Minus size={18} color={color.inkSub} strokeWidth={1.75} /></Press>
          <Press label="목표 한 번 늘리기" onPress={() => step(1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={color.inkSub} strokeWidth={1.75} /></Press>
        </View>
      </View>
      {/* 밤 달리기 선: 목표까지 달린 만큼, 눈금은 목표 횟수 */}
      <View style={{ height: 64, justifyContent: 'flex-end' }} accessibilityLabel={`목표 ${target}번 중 ${done}번`}>
        <View style={{ position: 'absolute', bottom: 2, left: `${Math.min(1, done / target) * 100}%`, marginLeft: done ? -44 : 0 }}><Mascot mood="focus" size={64} breathe={false} /></View>
        <RunLine ratio={done / target} done={color.mustard} />
        {Array.from({ length: target }, (_, i) => <View key={i} style={{ position: 'absolute', bottom: -3, left: `${((i + 1) / target) * 100}%`, marginLeft: -0.5, width: 1, height: 9, backgroundColor: color.iconDim }} />)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {dots.map((on, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 6 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.navy : 'transparent' }}>
              {on ? <Check size={15} color={color.onAccent} strokeWidth={2} /> : <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: color.iconDim }} />}
            </View>
            <Text v="caption" c={on ? color.ink : color.inkFaint}>{WEEK[i]}</Text>
          </View>
        ))}
      </View>
      <Text v="label" c={color.inkSub}>
        {done >= target ? '이번 주 목표 채웠어요.' : lowered ? `지난주엔 조금 버거웠어요. 이번 주는 ${target}회로 낮췄어요.` : '하루 빠져도 괜찮아요. 한 주에 몇 번 했는지만 봐요.'}
      </Text>
      <Text v="caption" c={color.inkFaint}>{sub}</Text>
    </Card>
  );
}

export default function Stats() {
  const { empty } = useLocalSearchParams<{ empty?: string }>();
  const [tab, setTab] = useState<0 | 1>(1); // v5: 집중이 메인 → 집중 먼저
  const { limitMin, goal, focusLog, sleep, plus } = useSettings();
  const [{ week, lastWeekAvgMin }] = useState(() => readWeek(limitMin));
  useEffect(() => { settleWeeklyGoal(); settleStreak(); }, []);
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
      <Text v="title" style={{ paddingTop: space.l }}>기록</Text>
      <Segmented value={tab} onChange={setTab} />

      {/* v6 A2: 큰 세리프 숫자 + 졸린 토끼(기록 = 하루를 돌아보는 자리), 얇은 막대(오늘만 남색) */}
      <View style={{ gap: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View style={{ gap: space.s, flexShrink: 1 }}>
            <Text v="caption" c={color.inkSub}>{tab === 0 ? '하루 평균 화면 시간' : '이번 주 집중'}</Text>
            <BigMinutes min={tab === 0 ? avg : vals.reduce((a, b) => a + b, 0)} size={56} />
            {tab === 0 && lastWeekAvgMin > avg ? <Text v="caption" c={color.inkSub}>지난주보다 <Text v="caption" c={color.accent} style={{ fontWeight: '700' }}>{formatMinutes(lastWeekAvgMin - avg)}</Text> 덜 봤어요</Text> : null}
          </View>
          <View style={{ width: 118, height: 118, borderRadius: 59, backgroundColor: color.wash, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden', marginRight: -space.xs }}><View style={{ marginBottom: -space.s }}><Mascot mood="yawn" size={110} /></View></View>
        </View>
        <View style={{ height: 150, flexDirection: 'row', alignItems: 'flex-end', gap: 10, borderBottomWidth: 1, borderBottomColor: color.line, paddingBottom: 0 }}>
          {tab === 0 ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 22 + (limitMin / max) * 128, borderTopWidth: 1, borderColor: color.iconDim }}>
            <Text v="micro" c={color.inkFaint} style={{ position: 'absolute', right: 0, bottom: 2, letterSpacing: 0 }}>한계 {formatMinutes(limitMin)}</Text>
          </View> : null}
          {week.map((d, i) => {
            const isToday = i === week.length - 1;
            const over = tab === 0 && !isToday && !kept[i];
            const fill = isToday ? color.accent : over ? color.over : color.barFill; // 넘은 날만 경고색
            const best = tab === 1 && !isToday && vals[i] > 0 && vals[i] === Math.max(...vals.slice(0, -1)) && vals.indexOf(vals[i]) === i; // 최고 기록 날: 막대 위 작은 머스터드 점
            return (
              <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                {best ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color.mustard }} /> : null}
                <View style={{ width: 14, height: Math.max(6, (vals[i] / max) * 128), borderTopLeftRadius: 7, borderTopRightRadius: 7, backgroundColor: fill }} />
                <Text v="caption" c={isToday ? color.accent : color.iconDim} style={isToday ? { fontWeight: '700' } : undefined}>{d.day}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <GoalCard target={goal.target} lowered={goal.lowered} dots={focusWeekDots(focusLog)} sub={`한계 지킨 날 ${kept.filter(Boolean).length}일 · 미션 ${missions}번 완료`} />

      <GoalStreak />

      <Press onPress={() => router.push('/records')} label="집중 기록 자세히 보기">
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <CalendarDays size={20} color={color.inkSub} strokeWidth={1.75} />
          <View style={{ flex: 1 }}>
            <Text v="bodyStrong">집중 기록 자세히</Text>
            <Text v="caption" c={color.inkSub}>일·주·월·연 · 태그별 · 달력 · 골든타임{plus ? '' : ' · 지난 기간은 플러스'}</Text>
          </View>
          <ChevronRight size={18} color={color.inkFaint} />
        </Card>
      </Press>

      {sleep.on ? (
        <View style={{ gap: space.m }}>
          <Press onPress={() => router.push('/sleep')} label="잠 지키기 설정">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              <Text v="caption" c={color.inkFaint} style={{ flex: 1 }}>잠</Text>
              <ChevronRight size={18} color={color.inkFaint} />
            </View>
          </Press>
          <SleepWeek />
        </View>
      ) : (
        <Press onPress={() => router.push('/sleep')} label="잠 지키기 켜기">
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <Moon size={20} color={color.accent} strokeWidth={1.5} />
            <Text v="label" c={color.inkSub} style={{ flex: 1 }}>잠 지키기를 켜면 밤에 쓴 폰과 일어난 시각이 여기 쌓여요</Text>
            <ChevronRight size={18} color={color.inkFaint} />
          </Card>
        </Press>
      )}

      {iosScreenTime && isAuthorized() ? (
        <View style={{ height: 520, borderRadius: radius.l, overflow: 'hidden', backgroundColor: color.bg }}>
          <UsageReport style={{ flex: 1 }} />
        </View>
      ) : null}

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
