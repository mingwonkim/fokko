import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { CalendarDays, Check, ChevronRight, Minus, Moon, Plus, X } from 'lucide-react-native';
import { Button, Card, Chip, Press, Screen, Text } from '@/ui/kit';
import { color, pastel, radius, space } from '@/ui/tokens';
import { formatMinutes, keptDay, missionDone } from '@/domain/rules';
import { focusWeekDots, GOAL_MAX, GOAL_MIN } from '@/domain/habits';
import { deleteMemo, setGoalTarget, settleWeeklyGoal, useSettings, type Memo } from '@/data/settings';
import { SleepWeek } from '@/ui/SleepWeek';
import { readWeek, useToday } from '@/data/usage';
import { iosScreenTime, isAuthorized } from '@/data/screentime';
import { UsageReport } from '@/ui/UsageReport';
import { withPlus } from '@/data/plus';

function Segmented({ value, onChange }: { value: 0 | 1; onChange: (v: 0 | 1) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: color.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
      {(['화면 시간', '집중'] as const).map((t, i) => (
        <View key={t} style={{ flex: 1 }}>
          <Press onPress={() => onChange(i as 0 | 1)} label={t} style={{ height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: value === i ? color.surface : 'transparent' }}>
            <Text v="label" c={value === i ? color.ink : color.inkSub} style={value === i ? { fontWeight: '600' } : undefined}>{t}</Text>
          </Press>
        </View>
      ))}
    </View>
  );
}

/** 집중 중 적은 딴생각 메모(최근 것 위) — 다 처리했으면 지운다 */
function MemoCard({ memos }: { memos: Memo[] }) {
  if (!memos.length) return null;
  return (
    <Card style={{ gap: space.s }}>
      <Text v="label" c={color.inkSub}>딴생각 메모</Text>
      {[...memos].reverse().slice(0, 30).map((m) => {
        const d = new Date(m.at);
        return (
          <View key={m.at} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
            <View style={{ flex: 1 }}>
              <Text v="body">{m.text}</Text>
              <Text v="caption" c={color.inkFaint}>{`${d.getMonth() + 1}월 ${d.getDate()}일${m.task ? ` · ${m.task}` : ''}`}</Text>
            </View>
            <Press label={`메모 지우기: ${m.text}`} onPress={() => deleteMemo(m.at)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <X size={18} color={color.inkFaint} />
            </Press>
          </View>
        );
      })}
    </Card>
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
    <Card tint="blush" style={{ gap: space.l }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.m }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="caption" c={pastel.blush.ink} style={{ fontWeight: '700' }}>이번 주 집중</Text>
          <Text v="hero" num>{done}<Text v="bodyStrong" c={color.inkFaint}> / {target}회</Text></Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Press label="목표 한 번 줄이기" onPress={() => step(-1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Minus size={18} color={color.inkSub} strokeWidth={1.75} /></Press>
          <Press label="목표 한 번 늘리기" onPress={() => step(1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={color.inkSub} strokeWidth={1.75} /></Press>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {dots.map((on, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 6 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? pastel.mint.mid : 'transparent' }}>
              {on ? <Check size={16} color={pastel.mint.ink} strokeWidth={2.5} /> : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color.surface, borderWidth: 1.5, borderColor: pastel.blush.mid }} />}
            </View>
            <Text v="caption" c={on ? color.ink : color.inkFaint}>{WEEK[i]}</Text>
          </View>
        ))}
      </View>
      <Text v="label" c={color.inkSub}>
        {done >= target ? '이번 주 목표 채웠어요.' : lowered ? `지난주엔 조금 버거웠어요. 이번 주는 ${target}회로 낮췄어요.` : '하루 빠져도 괜찮아요. 한 주에 몇 번인지만 세요.'}
      </Text>
      <Text v="caption" c={color.inkFaint}>{sub}</Text>
    </Card>
  );
}

export default function Stats() {
  const { empty } = useLocalSearchParams<{ empty?: string }>();
  const [tab, setTab] = useState<0 | 1>(0);
  const { limitMin, goal, focusLog, sleep, plus, memos } = useSettings();
  const [{ week, lastWeekAvgMin }] = useState(() => readWeek(limitMin));
  useEffect(() => settleWeeklyGoal(), []);
  const missions = week.filter((d) => d.focusMin > 0 && missionDone(d.focusMin, d.usedMin)).length;
  const { apps, live } = useToday();
  const done = week.slice(0, -1);
  const kept = done.map((d) => keptDay(d.usedMin, limitMin));
  const avg = Math.round(done.reduce((s, d) => s + d.usedMin, 0) / done.length);
  const max = Math.max(tab === 0 ? 240 : 150, ...week.map((d) => (tab === 0 ? d.usedMin : d.focusMin)));
  const vals = week.map((d) => (tab === 0 ? d.usedMin : d.focusMin));
  if (empty) return <EmptyStats />;
  return (
    <Screen sky={pastel.sky.edge}>
      <Text v="title" style={{ paddingTop: space.l }}>기록</Text>
      <Segmented value={tab} onChange={setTab} />

      <Card tint={tab === 0 ? 'sky' : 'blush'} style={{ gap: space.l }}>
        <View style={{ gap: 4 }}>
          <Text v="caption" c={pastel[tab === 0 ? 'sky' : 'blush'].ink} style={{ fontWeight: '700' }}>{tab === 0 ? '하루 평균' : '이번 주 집중'}</Text>
          <Text v="hero" num>{tab === 0 ? formatMinutes(avg) : formatMinutes(vals.reduce((a, b) => a + b, 0))}</Text>
          {tab === 0 && lastWeekAvgMin > avg ? <Text v="caption" c={color.inkSub}>지난주보다 {formatMinutes(lastWeekAvgMin - avg)} 덜 봤어요</Text> : null}
        </View>
        <View style={{ height: 150, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          {tab === 0 ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 22 + (limitMin / max) * 128, borderTopWidth: 1, borderColor: color.iconDim }}>
            <Text v="micro" c={color.inkFaint} style={{ position: 'absolute', right: 0, bottom: 2, letterSpacing: 0 }}>한계 {formatMinutes(limitMin)}</Text>
          </View> : null}
          {week.map((d, i) => {
            const isToday = i === week.length - 1;
            const over = tab === 0 && !isToday && !kept[i];
            const p = pastel[tab === 0 ? 'sky' : 'blush'];
            const fill = isToday ? p.strong : over ? color.over : p.mid; // 넘은 날만 경고 코랄
            return (
              <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View style={{ width: 28, height: Math.max(6, (vals[i] / max) * 128), borderRadius: 6, backgroundColor: fill }} />
                <Text v="caption" c={isToday ? color.ink : color.inkFaint} style={isToday ? { fontWeight: '700' } : undefined}>{d.day}</Text>
              </View>
            );
          })}
        </View>
      </Card>

      <GoalCard target={goal.target} lowered={goal.lowered} dots={focusWeekDots(focusLog)} sub={`한계 지킨 날 ${kept.filter(Boolean).length}일 · 미션 ${missions}번 완료`} />

      <MemoCard memos={memos} />

      <Press onPress={() => withPlus('history', () => router.push('/history'))} label="지난 기록 전체 보기">
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <CalendarDays size={20} color={color.inkSub} strokeWidth={1.75} />
          <Text v="bodyStrong" style={{ flex: 1 }}>지난 기록 전체</Text>
          {plus ? null : <Chip text="플러스" tone="accent" />}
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
          <Card tint="lilac" style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <Moon size={20} color={pastel.lilac.ink} strokeWidth={1.75} />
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
