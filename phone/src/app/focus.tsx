import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Aura, Backdrop, Button, Card, Chip, Press, Quote, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { nowTask } from '@/data/fake';
import { iosScreenTime, isAuthorized } from '@/data/screentime';
import { canHoldNotifications, endFocus, extendFocus, getSettings, startFocus, useSettings } from '@/data/settings';
import { wedgePath } from '@/domain/habits';
import { lineOf } from '@/domain/motivation';
import { ChevronDown, Volume2, VolumeX } from 'lucide-react-native';
import { LABEL, SCENES, fadeOutAmbient, playAmbient, resolveSound, setSoundPrefs, useSoundPrefs } from '@/audio/ambient';
import { SoundSheet } from '@/ui/SoundSheet';

// 설계서(docs/v4/design 3절): 부채꼴 232/안쪽 168, 토끼 120 + 빨강 오라(집중 무대에만), 시간은 원 아래.
// 보이는 타이머(evidence 7절): 남은 시간이 부채꼴 면적으로 줄어든다.
const D = 232, RC = D / 2, INNER = 84;

export default function Focus() {
  const { focus, locked, lockedNames, focusLen, dnd, iosPicked } = useSettings();
  const [now, setNow] = useState(() => Date.now());
  // 들어오면 진행 중 집중이 없을 때만 새로 시작(고른 길이)
  useEffect(() => {
    if (!getSettings().focus) startFocus(getSettings().focusLen, getSettings().task);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const total = (focus?.plannedMin ?? focusLen) * 60_000;
  const left = focus ? Math.max(0, focus.startedAt + total - now) : total;
  const p = 1 - left / total;
  // 다 채우면 저절로 끝. '딱 5분만'이면 끝내지 않고 더 할지 묻는다.
  const askMore = !!focus?.trial && left === 0;
  useEffect(() => {
    if (focus && left === 0 && !focus.trial) finish(800);
  }, [focus, left]);
  useEffect(() => { if (askMore) fadeOutAmbient(800); }, [askMore]);
  // 집중 중에만 고른 소리를 반복 재생(장면·소리·볼륨을 바꾸면 바로 반영)
  const prefs = useSoundPrefs();
  const sound = resolveSound(prefs);
  const running = !!focus && left > 0;
  useEffect(() => { if (running) playAmbient(sound, prefs.volume); }, [running, sound, prefs.volume]);
  const [sheet, setSheet] = useState(false);
  // 끝 화면: 한 만큼(분)과 그날의 '집중 끝' 한마디
  const [doneMin, setDoneMin] = useState<number | null>(null);
  function finish(fade: number) {
    const f = getSettings().focus;
    const m = f ? Math.round((Math.min(Date.now(), f.startedAt + f.plannedMin * 60_000) - f.startedAt) / 60_000) : 0;
    if (m < 1) router.back(); // 바로 그만두면 칭찬 화면 없이 닫는다
    else setDoneMin(m);
    endFocus();
    fadeOutAmbient(fade);
  }
  const mm = Math.floor(left / 60_000), ss = Math.floor((left % 60_000) / 1000);
  const scene = prefs.scene;
  const nLocked = iosScreenTime ? (isAuthorized() ? iosPicked.locked ?? 0 : 0) : new Set(locked.map((p) => lockedNames[p] ?? p)).size;
  if (doneMin != null) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: color.bg, padding: space.gutter }}>
        <Backdrop />
        <View style={{ flex: 1, justifyContent: 'center', gap: space.xxl }}>
          <Animated.View entering={ZoomIn.springify().damping(12)} style={{ alignItems: 'center', justifyContent: 'center', height: 200 }}>
            <Aura size={220} />
            <Mascot mood="praise" size={160} />
          </Animated.View>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text v="hero" num>{doneMin}분</Text>
            <Text v="label" c={color.inkSub}>집중했어요</Text>
          </View>
          <Quote line={lineOf('afterFocus')} label="집중 끝" />
        </View>
        <Button kind="dark" title="홈으로" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg, padding: space.gutter }}>
      <Backdrop />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        {nLocked > 0 ? <Chip tone="dark" text={`앱 ${nLocked}개 잠금 중`} /> : null}
        {dnd && canHoldNotifications() && !askMore ? <Chip tone="good" text="알림 보류 중" /> : null}
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl }}>
        <View style={{ width: D, height: D, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`남은 시간 ${mm}분`}>
          <Svg width={D} height={D} style={{ position: 'absolute' }}>
            <Circle cx={RC} cy={RC} r={RC} fill={color.surface} />
            <Path d={wedgePath(RC, RC, RC - 6, 1 - p)} fill={color.accent} />
            <Circle cx={RC} cy={RC} r={INNER} fill={color.bg} />
          </Svg>
          <Aura size={INNER * 2} strength={0.3} />
          <Mascot mood="focus" size={120} />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text v="label" c={color.inkSub}>남은 시간</Text>
          <Text v="hero" num>{`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`}</Text>
          <Text v="label" c={color.inkSub}>{focus?.task ?? nowTask}</Text>
        </View>
        {focus?.firstAction || focus?.ifThen ? (
          <Card style={{ alignSelf: 'stretch', gap: space.s, paddingVertical: space.l }}>
            {focus.firstAction ? <Text v="label"><Text v="label" c={color.inkSub}>첫 행동  </Text>{focus.firstAction}</Text> : null}
            {focus.ifThen ? <Text v="label"><Text v="label" c={color.inkSub}>폰을 집고 싶으면 → </Text>{focus.ifThen}</Text> : null}
          </Card>
        ) : null}
        {askMore ? null : (<>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          {SCENES.map((x) => (
            <Press key={x} label={`장면 ${x}`} onPress={() => setSoundPrefs({ scene: x })} style={{ height: 40, paddingHorizontal: space.l, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: scene === x ? color.ink : color.surface }}>
              <Text v="label" c={scene === x ? color.bg : color.ink}>{x}</Text>
            </Press>
          ))}
        </View>
        <Press label="집중 소리 고르기" onPress={() => setSheet(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, height: 32, paddingHorizontal: space.m, borderRadius: radius.pill, backgroundColor: color.surface }}>
          {sound ? <Volume2 size={16} color={color.ink} /> : <VolumeX size={16} color={color.inkSub} />}
          <Text v="caption" c={sound ? color.ink : color.inkSub}>{sound ? LABEL[sound] : '소리 끔'}</Text>
          <ChevronDown size={14} color={color.inkSub} />
        </Press>
        </>)}
      </View>
      {askMore ? (
        <Card style={{ gap: space.m, marginBottom: space.s }}>
          <Text v="heading">{focus?.plannedMin}분 했어요. 더 할까요?</Text>
          <Button kind="dark" title={`${focusLen}분까지 계속`} onPress={() => extendFocus(focusLen)} />
          <Button kind="ghost" title="여기서 끝" onPress={() => finish(0)} />
        </Card>
      ) : (
        <Button kind="ghost" title="그만하기" onPress={() => finish(800)} />
      )}
      <SoundSheet open={sheet} onClose={() => setSheet(false)} />
    </SafeAreaView>
  );
}
