// 시동 걸기(evidence 3·4절): 공부 직전 잠깐 움직이거나 밖을 걷고, 끝나면 바로 집중 타이머로(사이에 폰 틈이 없게).
// 효과를 약속하는 문구는 쓰지 않는다. 운동은 잠금 해제 조건이 아니며 언제든 건너뛸 수 있다.
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Button, Press, Text, TopBar } from '@/ui/kit';
import { color, radius, space, stateTint } from '@/ui/tokens';
import { TRIAL_MIN, wedgePath } from '@/domain/habits';
import { getSettings, startFocus } from '@/data/settings';

const PLANS = {
  move: { title: '움직이고 시작', mins: [3, 5, 10], body: '제자리 걷기, 계단 오르내리기, 팔 벌려 뛰기 중 편한 것으로. 숨이 조금 찰 정도면 돼요.', note: (m: number) => (m <= 3 ? '3분은 가볍게 몸만 깨우는 정도예요.' : '') },
  walk: { title: '밖에 걷고 시작', mins: [10, 15, 20], body: '집 앞이나 공원을 걸어요. 돌아올 즈음 타이머가 끝나요.', note: () => '' },
} as const;
const D = 200;

export default function Warmup() {
  const { mode, trial } = useLocalSearchParams<{ mode?: 'move' | 'walk'; trial?: string }>();
  const plan = PLANS[mode === 'walk' ? 'walk' : 'move'];
  const [min, setMin] = useState<number>(plan.mins[1]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [startedAt]);
  const total = min * 60_000;
  const left = startedAt ? Math.max(0, startedAt + total - now) : total;

  const begin = () => {
    const s = getSettings();
    if (!s.focus) startFocus(trial ? TRIAL_MIN : s.focusLen, s.task, Date.now(), { trial: !!trial });
    router.replace('/focus');
  };
  useEffect(() => { if (startedAt && left === 0) begin(); }, [startedAt, left]); // eslint-disable-line react-hooks/exhaustive-deps

  const mm = Math.floor(left / 60_000), ss = Math.floor((left % 60_000) / 1000);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint.clear, paddingHorizontal: space.gutter }}>
      <TopBar title={plan.title} onBack={() => router.back()} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl }}>
        <Svg width={D} height={D}>
          <Circle cx={D / 2} cy={D / 2} r={D / 2} fill={color.surface} />
          <Path d={wedgePath(D / 2, D / 2, D / 2 - 8, left / total)} fill={color.warn} />
          <Circle cx={D / 2} cy={D / 2} r={6} fill={color.ink} />
        </Svg>
        <Text v="hero" num>{`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`}</Text>
        {!startedAt ? (
          <View style={{ flexDirection: 'row', gap: space.s }}>
            {plan.mins.map((m) => (
              <Press key={m} label={`${m}분`} onPress={() => setMin(m)} style={{ height: 40, paddingHorizontal: space.xl, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: min === m ? color.ink : color.surface }}>
                <Text v="label" c={min === m ? color.onDark : color.ink}>{m}분</Text>
              </Press>
            ))}
          </View>
        ) : null}
        <View style={{ gap: space.s, paddingHorizontal: space.l }}>
          <Text v="body" c={color.inkSub} center>{plan.body}</Text>
          {plan.note(min) ? <Text v="caption" c={color.inkFaint} center>{plan.note(min)}</Text> : null}
          <Text v="caption" c={color.inkFaint} center>끝나면 바로 집중 {trial ? TRIAL_MIN : getSettings().focusLen}분이 시작돼요.</Text>
        </View>
      </View>
      <View style={{ gap: space.s, paddingBottom: space.xl }}>
        {!startedAt ? <Button kind="dark" title={`${min}분 시작`} onPress={() => { setStartedAt(Date.now()); setNow(Date.now()); }} /> : null}
        <Button kind="ghost" title={startedAt ? '다 했어요, 집중 시작' : '건너뛰고 집중 시작'} onPress={begin} />
      </View>
    </SafeAreaView>
  );
}
