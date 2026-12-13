import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, IconButton, Quote, Text } from '@/ui/kit';
import { color, space, pastel } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { nowTask } from '@/data/fake';
import { iosScreenTime, isAuthorized } from '@/data/screentime';
import { canHoldNotifications, endFocus, extendFocus, getSettings, startFocus, useSettings } from '@/data/settings';
import { lineOf } from '@/domain/motivation';
import { Lock, PencilLine, Volume2, VolumeX } from 'lucide-react-native';
import { fadeOutAmbient, playAmbient, resolveSound, useSoundPrefs } from '@/audio/ambient';
import { SoundSheet } from '@/ui/SoundSheet';
import { MemoSheet } from '@/ui/MemoSheet';

// 2차(Fable): 지름 280 링(선 4, 빨강은 남은 시간만큼), 안에 토끼 140, 아래 64pt 타이머. 장면·소리는 우상단 버튼 하나.
// 보이는 타이머(evidence 7절): 남은 시간이 빨간 호 길이로 줄어든다.
const D = 280, SW = 4, R = (D - SW) / 2, CIRC = 2 * Math.PI * R;

export default function Focus() {
  const { focus, locked, lockedNames, focusLen, dnd, iosPicked, memos } = useSettings();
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
  const [memo, setMemo] = useState(false);
  // 끝 화면: 한 만큼(분)과 그날의 '집중 끝' 한마디
  const [doneMin, setDoneMin] = useState<number | null>(null);
  const [doneFrom, setDoneFrom] = useState(0); // 끝난 집중의 시작 시각 — 그동안 적은 메모를 끝 화면에 보여 준다
  function finish(fade: number) {
    const f = getSettings().focus;
    setDoneFrom(f?.startedAt ?? 0);
    const m = f ? Math.round((Math.min(Date.now(), f.startedAt + f.plannedMin * 60_000) - f.startedAt) / 60_000) : 0;
    if (m < 1) router.back(); // 바로 그만두면 칭찬 화면 없이 닫는다
    else setDoneMin(m);
    endFocus();
    fadeOutAmbient(fade);
  }
  const mm = Math.floor(left / 60_000), ss = Math.floor((left % 60_000) / 1000);
  const nLocked = iosScreenTime ? (isAuthorized() ? iosPicked.locked ?? 0 : 0) : new Set(locked.map((p) => lockedNames[p] ?? p)).size;
  const sessionMemos = doneMin != null ? memos.filter((m) => m.at >= doneFrom) : [];
  if (doneMin != null) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: pastel.mint.bg, padding: space.gutter }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: space.xxl }}>
          <Animated.View entering={ZoomIn.springify().damping(12)} style={{ alignItems: 'center' }}>
            <Mascot mood="praise" size={140} />
          </Animated.View>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text v="hero" num>{doneMin}분</Text>
            <Text v="label" c={color.inkSub}>집중했어요</Text>
          </View>
          <Quote line={lineOf('afterFocus')} label="집중 끝" />
          {sessionMemos.length ? (
            <Card style={{ gap: space.s }}>
              <Text v="caption" c={color.inkSub}>집중하며 적은 메모</Text>
              {sessionMemos.map((m) => <Text key={m.at} v="body">· {m.text}</Text>)}
            </Card>
          ) : null}
        </View>
        <Button kind="dark" title="홈으로" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: pastel.blush.bg, padding: space.gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          {nLocked > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Lock size={14} color={color.inkFaint} strokeWidth={1.75} /><Text v="caption" c={color.inkFaint}>앱 {nLocked}개 잠금 중</Text></View> : null}
          {dnd && canHoldNotifications() && !askMore ? <Text v="caption" c={color.inkFaint}>알림 보류 중</Text> : null}
        </View>
        {askMore ? null : (
          <IconButton label="장면과 소리 고르기" onPress={() => setSheet(true)}>
            {sound ? <Volume2 size={24} color={color.inkSub} strokeWidth={1.75} /> : <VolumeX size={24} color={color.inkFaint} strokeWidth={1.75} />}
          </IconButton>
        )}
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxxl, paddingBottom: space.xxxl }}>
        <View style={{ width: D, height: D, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`남은 시간 ${mm}분`}>
          <Svg width={D} height={D} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={D / 2} cy={D / 2} r={R} stroke={color.surface} strokeWidth={SW} fill="none" />
            <Circle cx={D / 2} cy={D / 2} r={R} stroke={pastel.blush.strong} strokeWidth={SW} fill="none" strokeLinecap="round" strokeDasharray={`${CIRC} ${CIRC}`} strokeDashoffset={CIRC * p} />
          </Svg>
          <Mascot mood="focus" size={160} />
        </View>
        <View style={{ alignItems: 'center', gap: space.xs }}>
          <Text v="timer" num>{`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`}</Text>
          <Text v="label" c={color.inkSub}>{focus?.task ?? nowTask}</Text>
        </View>
        {focus?.firstAction || focus?.ifThen ? (
          <Card style={{ alignSelf: 'stretch', gap: space.s, paddingVertical: space.l }}>
            {focus.firstAction ? <Text v="label"><Text v="label" c={color.inkSub}>첫 행동  </Text>{focus.firstAction}</Text> : null}
            {focus.ifThen ? <Text v="label"><Text v="label" c={color.inkSub}>폰을 집고 싶으면 → </Text>{focus.ifThen}</Text> : null}
          </Card>
        ) : null}
      </View>
      {askMore ? (
        <Card style={{ gap: space.m, marginBottom: space.s }}>
          <Text v="heading">{focus?.plannedMin}분 했어요. 더 할까요?</Text>
          <Button kind="dark" title={`${focusLen}분까지 계속`} onPress={() => extendFocus(focusLen)} />
          <Button kind="ghost" title="여기서 끝" onPress={() => finish(0)} />
        </Card>
      ) : (
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <View style={{ flex: 1 }}><Button kind="soft" title="딴생각 메모" icon={<PencilLine size={18} color={color.ink} strokeWidth={1.75} />} onPress={() => setMemo(true)} /></View>
          <View style={{ flex: 1 }}><Button kind="ghost" title="그만하기" onPress={() => finish(800)} /></View>
        </View>
      )}
      <SoundSheet open={sheet} onClose={() => setSheet(false)} />
      <MemoSheet open={memo} onClose={() => setMemo(false)} />
    </SafeAreaView>
  );
}
