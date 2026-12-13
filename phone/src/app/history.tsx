// 지난 기록 전체(플러스): 주마다 집중 횟수·시간·집중한 날. 무료면 결제 화면 안내만.
import { router } from 'expo-router';
import { View } from 'react-native';
import { Bar, Card, Screen, Text, TopBar } from '@/ui/kit';
import { color, pastel, space } from '@/ui/tokens';
import { formatMinutes } from '@/domain/rules';
import { weeklyHistory } from '@/domain/history';
import { canUse } from '@/domain/plus';
import { useSettings } from '@/data/settings';
import { PlusCard } from '@/ui/PlusCard';

const md = (t: number) => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };

export default function History() {
  const { focusLog, plus } = useSettings();
  const rows = weeklyHistory(focusLog);
  const max = Math.max(60, ...rows.map((r) => r.minutes));
  return (
    <Screen bottomInset={40}>
      <TopBar onBack={() => router.back()} />
      <Text v="title">지난 기록</Text>
      {!canUse('history', plus) ? (
        <PlusCard feature="history" text="처음 집중한 주부터 지금까지, 주마다 얼마나 집중했는지 전부 볼 수 있어요." />
      ) : rows.length === 0 ? (
        <Text v="body" c={color.inkSub}>첫 집중을 마치면 여기에 주마다 쌓여요.</Text>
      ) : (
        <Card tint="blush" style={{ gap: space.l }}>
          {rows.map((r, i) => (
            <View key={r.start} style={{ gap: space.s }} accessible accessibilityLabel={`${md(r.start)} 주, 집중 ${r.sessions}번 ${formatMinutes(r.minutes)}`}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.s }}>
                <Text v="bodyStrong" style={{ flex: 1 }}>{i === 0 ? '이번 주' : `${md(r.start)} 주`}</Text>
                <Text v="label" c={color.inkSub} num>{r.sessions ? `${r.days}일 · ${r.sessions}번 · ${formatMinutes(r.minutes)}` : '쉰 주'}</Text>
              </View>
              <Bar ratio={r.minutes / max} fill={pastel.blush.strong} track={pastel.blush.edge} h={8} />
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
