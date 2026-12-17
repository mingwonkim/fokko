import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Platform, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, IconButton, Quote, RunLine, Text } from '@/ui/kit';
import { color, motion, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { nowTask } from '@/data/fake';
import { iosScreenTime, isAuthorized } from '@/data/screentime';
import { canHoldNotifications, cancelFocus, endFocus, endRest, extendFocus, getSettings, startFocus, startRest, useSettings } from '@/data/settings';
import { lineOf } from '@/domain/motivation';
import { CANCEL_MS, REST_LENGTHS } from '@/domain/records';
import { liveVisible, openAppSettings } from '@/data/live';
import { BellOff, Lock, PencilLine, Volume2, VolumeX, X } from 'lucide-react-native';
import { fadeOutAmbient, playAmbient, resolveSound, useSoundPrefs } from '@/audio/ambient';
import { SoundSheet } from '@/ui/SoundSheet';
import { MemoSheet } from '@/ui/MemoSheet';

// v6 A2 '밤 달리기'(docs/v6/screens-a2): 집중 중은 남색 밤 + 세리프 큰 타이머, 토끼가 진행 선 위를 달려간다(보이는 타이머, evidence 7절).
// 휴식은 크림 바탕에 남은 만큼 줄어드는 링(남색), 끝 화면은 칭찬 토끼.
const D = 240, SW = 3, R = (D - SW) / 2, CIRC = 2 * Math.PI * R;
const RUN = 168; // 달리는 토끼 크기

export default function Focus() {
  const { focus, locked, lockedNames, focusLen, dnd, iosPicked, memos, rest, restLen, focusLockAll } = useSettings();
  const [now, setNow] = useState(() => Date.now());
  // 들어오면 진행 중 집중·휴식이 없을 때만 새로 시작(고른 길이)
  useEffect(() => {
    if (!getSettings().focus && !getSettings().rest) startFocus(getSettings().focusLen, getSettings().task);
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
  const [askStop, setAskStop] = useState(false); // 10초 뒤 그만두기는 한 번 더 묻는다
  const canCancel = !!focus && now - focus.startedAt < CANCEL_MS;
  // 잠금 화면에 남은 시간이 안 보이는 설정이면 알려 준다(옛 Fokko 시작 안내)
  const [hidden, setHidden] = useState(false);
  useEffect(() => { liveVisible().then((v) => setHidden(!v)).catch(() => {}); }, [focus?.startedAt]);
  function cancel() {
    cancelFocus();
    fadeOutAmbient(300);
    router.back();
  }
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
  const { width } = useWindowDimensions();
  const lineW = width - space.gutter * 2;
  if (rest) {
    // 휴식: 민트 칸, 남은 만큼 줄어드는 링. 끝나면 다시 집중할지 고른다(잠금 화면·끝 알림은 data/live)
    const rTotal = rest.min * 60_000, rLeft = Math.max(0, rest.startedAt + rTotal - now);
    const rm = Math.floor(rLeft / 60_000), rs = Math.floor((rLeft % 60_000) / 1000);
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: color.bg, padding: space.gutter }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxxl }}>
          <View style={{ width: D, height: D, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`휴식 남은 시간 ${rm}분`}>
            <Svg width={D} height={D} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={D / 2} cy={D / 2} r={R} stroke={color.line} strokeWidth={1} fill="none" />
              <Circle cx={D / 2} cy={D / 2} r={R} stroke={color.accent} strokeWidth={SW} fill="none" strokeLinecap="round" strokeDasharray={`${CIRC} ${CIRC}`} strokeDashoffset={CIRC * (1 - rLeft / rTotal)} />
            </Svg>
            <Animated.View entering={FadeIn.duration(motion.enter)}><Mascot mood="yawn" size={160} /></Animated.View>
          </View>
          <View style={{ alignItems: 'center', gap: space.xs }}>
            <Text v="timer" num>{`${String(rm).padStart(2, '0')}:${String(rs).padStart(2, '0')}`}</Text>
            <Text v="label" c={color.inkSub}>{rLeft > 0 ? '쉬는 중 · 물 한 잔, 기지개 한 번' : '휴식 끝'}</Text>
          </View>
        </View>
        {rLeft > 0 ? (
          <Button kind="ghost" title="휴식 끝내기" onPress={() => { endRest(); router.back(); }} />
        ) : (
          <View style={{ gap: space.m }}>
            <Button kind="hero" title={`다시 집중 · ${focusLen}분`} onPress={() => { endRest(); startFocus(focusLen, getSettings().task); }} />
            <Button kind="ghost" title="홈으로" onPress={() => { endRest(); router.back(); }} />
          </View>
        )}
      </SafeAreaView>
    );
  }
  if (doneMin != null) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: color.bg, padding: space.gutter }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: space.xxl }}>
          <Animated.View entering={FadeIn.duration(motion.enter)} style={{ alignItems: 'center' }}>
            <Mascot mood="praise" size={180} />
          </Animated.View>
          <Text v="title" center>{`${doneMin}분, 해냈어요`}</Text>
          <Quote line={lineOf('afterFocus')} label="집중 끝" />
          {sessionMemos.length ? (
            <Card style={{ gap: space.s }}>
              <Text v="caption" c={color.inkSub}>집중하며 적은 메모</Text>
              {sessionMemos.map((m) => <Text key={m.at} v="body">· {m.text}</Text>)}
            </Card>
          ) : null}
        </View>
        <View style={{ gap: space.m }}>
          <Text v="caption" c={color.inkSub} center>잠깐 쉬어 갈까요? 쉴 시간을 골라요</Text>
          <View style={{ flexDirection: 'row', gap: space.s }}>
            {REST_LENGTHS.map((m) => (
              <View key={m} style={{ flex: 1 }}>
                <Button kind={m === restLen ? 'dark' : 'soft'} title={`${m}분`} onPress={() => { setDoneMin(null); startRest(m); }} />
              </View>
            ))}
          </View>
          <Button kind="ghost" title="쉬지 않고 홈으로" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.night, padding: space.gutter }}>
      <StatusBar style="light" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          {focusLockAll && (!iosScreenTime || isAuthorized()) || nLocked > 0 ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Lock size={14} color={color.nightSub} strokeWidth={1.5} /><Text v="caption" c={color.nightSub}>{focusLockAll ? '대부분의 앱 잠금 중' : `앱 ${nLocked}개 잠금 중`}</Text></View> : null}
          {dnd && canHoldNotifications() && !askMore ? <Text v="caption" c={color.nightSub}>알림 보류 중</Text> : null}
        </View>
        {askMore ? null : (
          <IconButton label="장면과 소리 고르기" onPress={() => setSheet(true)}>
            {sound ? <Volume2 size={24} color={color.nightSub} strokeWidth={1.5} /> : <VolumeX size={24} color={color.nightSub} strokeWidth={1.5} />}
          </IconButton>
        )}
      </View>
      {hidden && !askMore ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, marginTop: space.s, backgroundColor: color.nightCard }}>
          <BellOff size={20} color={color.nightInk} strokeWidth={1.5} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text v="label" c={color.nightInk} style={{ fontWeight: '600' }}>잠금 화면에 남은 시간이 안 보여요</Text>
            <Text v="caption" c={color.nightSub}>{Platform.OS === 'ios' ? '설정 › Fokko › 실시간 현황을 켜 주세요' : '알림을 허용하면 잠금 화면에 보여요'}</Text>
          </View>
          <Button kind="night" title="켜기" style={{ height: 40, paddingHorizontal: space.l }} onPress={openAppSettings} />
          <IconButton label="안내 닫기" onPress={() => setHidden(false)}><X size={18} color={color.nightSub} /></IconButton>
        </Card>
      ) : null}
      <View style={{ flex: 1, justifyContent: 'center', gap: space.xxxl }}>
        <View style={{ alignItems: 'center', gap: space.s }} accessibilityLabel={`남은 시간 ${mm}분`}>
          <Text v="caption" c={color.nightSub} style={{ letterSpacing: 2 }}>집중하는 중</Text>
          <Text v="timer" c={color.nightInk} num>{`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`}</Text>
          <Text v="bodyStrong" c={color.nightInk} style={{ fontWeight: '500' }}>{focus?.task ?? nowTask}</Text>
          {focus?.firstAction ? <Text v="label" c={color.nightSub} center>{`먼저 ${focus.firstAction}`}</Text> : null}
          {focus?.ifThen ? <Text v="caption" c={color.nightSub} center>{`폰을 집고 싶으면 → ${focus.ifThen}`}</Text> : null}
        </View>
        {/* 밤 달리기: 토끼가 지나온 만큼 선 위를 달려간다 */}
        <View style={{ height: RUN + 24 }}>
          <View style={{ position: 'absolute', bottom: 22, left: Math.min(lineW - RUN * 0.75, Math.max(-RUN * 0.3, lineW * p - RUN * 0.55)) }}>
            <Mascot mood="focus" size={RUN} />
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 18 }}><RunLine ratio={p} done={color.nightSage} rest={color.nightLine} /></View>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text v="caption" c={color.nightSub} num>0</Text>
            <Text v="caption" c={color.nightSub} num>{`${focus?.plannedMin ?? focusLen}분`}</Text>
          </View>
        </View>
      </View>
      {askMore ? (
        <Card style={{ gap: space.m, marginBottom: space.s, backgroundColor: color.bg }}>
          <Text v="heading">{focus?.plannedMin}분 했어요. 더 할까요?</Text>
          <Button kind="dark" title={`${focusLen}분까지 계속`} onPress={() => extendFocus(focusLen)} />
          <Button kind="ghost" title="여기서 끝" onPress={() => finish(0)} />
        </Card>
      ) : askStop ? (
        <Card style={{ gap: space.m, marginBottom: space.s, backgroundColor: color.bg }}>
          <Text v="heading">여기서 그만둘까요?</Text>
          <Text v="label" c={color.inkSub}>지금까지 한 {Math.floor((now - (focus?.startedAt ?? now)) / 60_000)}분은 기록에 남아요.</Text>
          <Button kind="dark" title="계속 집중" onPress={() => setAskStop(false)} />
          <Button kind="ghost" title="그만두기" onPress={() => { setAskStop(false); finish(800); }} />
        </Card>
      ) : (
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <View style={{ flex: 1 }}><Button kind="night" title="딴생각 메모" icon={<PencilLine size={18} color={color.nightInk} strokeWidth={1.5} />} onPress={() => setMemo(true)} /></View>
          <View style={{ flex: 1 }}>
            {canCancel
              ? <Button kind="nightGhost" title={`취소 · ${Math.ceil((CANCEL_MS - (now - focus!.startedAt)) / 1000)}초`} onPress={cancel} />
              : <Button kind="nightGhost" title="그만두기" onPress={() => setAskStop(true)} />}
          </View>
        </View>
      )}
      <SoundSheet open={sheet} onClose={() => setSheet(false)} />
      <MemoSheet open={memo} onClose={() => setMemo(false)} />
    </SafeAreaView>
  );
}
