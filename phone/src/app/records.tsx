// 집중 기록(옛 Fokko 기록 탭): 일·주·월·연 + 앞뒤 이동 · 합계 · 막대 · 태그별 · 달력 · 골든타임 · 세션 목록.
// 지금 기간은 무료, 지난 기간으로 넘어가면 '지난 기록 전체'(플러스, domain/plus 'history').
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ChevronLeft, ChevronRight, Clock, Hash } from 'lucide-react-native';
import { Card, IconButton, Screen, Seg, StatCell, Text, TopBar } from '@/ui/kit';
import { color, pastel, space } from '@/ui/tokens';
import { formatMinutes } from '@/domain/rules';
import { buckets, minutesIn, periodRange, sessionsIn, type Period, type Session } from '@/domain/records';
import { useSettings } from '@/data/settings';
import { withPlus } from '@/data/plus';
import { Bars, GoldenTime, MonthHeat, SessionList, TagBreakdown } from '@/ui/RecordParts';

const PERIODS: { v: Period; t: string }[] = [{ v: 'day', t: '일' }, { v: 'week', t: '주' }, { v: 'month', t: '월' }, { v: 'year', t: '연' }];

export default function Records() {
  const s = useSettings();
  const [p, setP] = useState<Period>('week');
  const [offset, setOffset] = useState(0);
  const [now] = useState(() => Date.now()); // 화면을 연 시각 기준
  // 진행 중 집중도 지난 분만큼 넣는다
  const log: Session[] = [...s.focusLog, ...(s.focus ? [{ start: s.focus.startedAt, end: Math.min(now, s.focus.startedAt + s.focus.plannedMin * 60_000), task: s.focus.task, tag: s.focus.tag }] : [])];
  const r = periodRange(p, offset, now);
  const total = minutesIn(log, r.from, r.to);
  const count = sessionsIn(log, r.from, r.to).length;
  const bars = buckets(p, r.from, r.to).map((b) => ({ label: b.label, value: minutesIn(log, b.from, b.to) }));
  const back = () => withPlus('history', () => setOffset(offset - 1));
  const monthFrom = p === 'year' ? periodRange('month', 0, now).from : new Date(new Date(r.from).getFullYear(), new Date(r.from).getMonth(), 1).getTime();

  return (
    <Screen bottomInset={60} sky={pastel.blush.edge}>
      <TopBar title="집중 기록" onBack={() => router.back()} />
      <Seg items={PERIODS} value={p} onChange={(v) => { setP(v); setOffset(0); }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton label="이전 기간" onPress={back}><ChevronLeft size={22} color={color.ink} /></IconButton>
        <Text v="heading">{r.label}</Text>
        <IconButton label="다음 기간" onPress={() => offset < 0 && setOffset(offset + 1)}><ChevronRight size={22} color={offset < 0 ? color.ink : color.line} /></IconButton>
      </View>

      <Animated.View key={`${p}${offset}`} entering={FadeInDown.springify().damping(14)} style={{ gap: space.section }}>
        <View style={{ flexDirection: 'row', gap: space.l }}>
          <StatCell tint="blush" icon={<Clock size={20} color={pastel.blush.ink} strokeWidth={2.2} />} label="집중 시간" value={formatMinutes(total)} />
          <StatCell tint="sky" icon={<Hash size={20} color={pastel.sky.ink} strokeWidth={2.2} />} label="집중 횟수" value={`${count}번`} />
        </View>
        {total > 0 ? (
          <Card style={{ gap: space.m }}>
            <Text v="label" c={color.inkSub}>{p === 'day' ? '시간대별' : p === 'year' ? '달별' : '날짜별'}</Text>
            <Bars items={bars} />
          </Card>
        ) : (
          <Text v="body" c={color.inkSub} center>이 기간엔 집중 기록이 없어요.</Text>
        )}
        <TagBreakdown log={log} from={r.from} to={r.to} tags={s.tags} />
        {p !== 'day' ? <MonthHeat log={log} monthFrom={monthFrom} /> : null}
        <GoldenTime log={log} from={r.from} to={r.to} />
        {count ? <Text v="caption" c={color.inkSub} style={{ fontWeight: '700' }}>세션 {count}</Text> : null}
        <SessionList log={log} from={r.from} to={r.to} tags={s.tags} />
      </Animated.View>
    </Screen>
  );
}
