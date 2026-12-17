// 홈 챌린지 카드(참여 중일 때만): 몇 주째 · 이번 주 도장 · 폰 사용 어림/목표. 누르면 챌린지 화면.
import { router } from 'expo-router';
import { View } from 'react-native';
import { ChevronRight, ShieldCheck } from 'lucide-react-native';
import { Press, RunLine, Text } from '@/ui/kit';
import { color, font, radius, space } from '@/ui/tokens';
import { challengeMin, stampsNeed, stampsThisWeek, targetAvg, weekEnd, weekScreen } from '@/domain/challenge';
import { useSettings } from '@/data/settings';
import { now } from '@/data/challenge';

export function ChallengeHomeCard() {
  const run = useSettings().challenge;
  if (!run || run.status !== 'active') return null;
  const need = stampsNeed(run.baselineMin, run.week), got = stampsThisWeek(run);
  const target = targetAvg(run.baselineMin, run.week);
  const scr = weekScreen(run, Math.min(now(), weekEnd(run)));
  const screen = target === null ? '' : ` · 폰 ${scr.avg !== null ? `약 ${challengeMin(scr.avg)}` : '—'} / 목표 ${challengeMin(target)} 이하`;
  return (
    <Press onPress={() => router.push('/challenge')} label={`챌린지 ${run.week}주째. 이번 주 도장 ${got}/${need}${screen}`} style={{ backgroundColor: color.bg, borderWidth: 1, borderColor: color.line, borderRadius: radius.m, padding: space.l, gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <Text v="heading" c={color.inkStrong} style={{ fontFamily: font.num, fontWeight: '400' }}>{run.week}<Text v="label" c={color.inkStrong} style={{ fontFamily: font.serif }}>주째</Text></Text>
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="label" c={color.ink} style={{ fontWeight: '600' }}>{`챌린지 · 도장 ${got}/${need}`}</Text>
          {target !== null ? <Text v="caption" c={color.inkSub}>{`챌린지 목표 · 폰 하루 평균 ${challengeMin(target)} 이하`}</Text> : null}
        </View>
        {run.shield ? <ShieldCheck size={18} color={color.mustard} fill={color.mustardSoft} strokeWidth={1.6} accessibilityLabel={`실패 방어권 ${run.shield}개`} /> : null}
        <ChevronRight size={18} color={color.inkSub} />
      </View>
      <RunLine ratio={got / need} />
    </Press>
  );
}
