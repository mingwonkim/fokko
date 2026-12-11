import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Chip, Press, Text } from '@/ui/kit';
import { color, radius, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { nowTask } from '@/data/fake';
import { endFocus, getSettings, startFocus, useSettings } from '@/data/settings';
import { Volume2, VolumeX } from 'lucide-react-native';
import { LABEL, SCENES, fadeOutAmbient, playAmbient, resolveSound, setSoundPrefs, useSoundPrefs } from '@/audio/ambient';
import { SoundSheet } from '@/ui/SoundSheet';

// 설계서 2절: 링 232·선 12, 캐릭터 88, 시간은 링 아래, 장면은 한 단어 칩.
const W = 12, R = (232 - W) / 2, C = 2 * Math.PI * R;

export default function Focus() {
  const { focus, locked, lockedNames } = useSettings();
  const [now, setNow] = useState(() => Date.now());
  // 들어오면 진행 중 집중이 없을 때만 새로 시작(25분)
  useEffect(() => {
    if (!getSettings().focus) startFocus(25, getSettings().task);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const total = (focus?.plannedMin ?? 25) * 60_000;
  const left = focus ? Math.max(0, focus.startedAt + total - now) : total;
  const p = 1 - left / total;
  // 다 채우면 저절로 끝
  useEffect(() => {
    if (focus && left === 0) { endFocus(); fadeOutAmbient(); router.back(); }
  }, [focus, left]);
  // 집중 중에만 고른 소리를 반복 재생(장면·소리·볼륨을 바꾸면 바로 반영)
  const prefs = useSoundPrefs();
  const sound = resolveSound(prefs);
  const running = !!focus && left > 0;
  useEffect(() => { if (running) playAmbient(sound, prefs.volume); }, [running, sound, prefs.volume]);
  const [sheet, setSheet] = useState(false);
  const mm = Math.floor(left / 60_000), ss = Math.floor((left % 60_000) / 1000);
  const scene = prefs.scene;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint.focus, padding: space.gutter }}>
      <View style={{ flexDirection: 'row' }}>
        <Chip tone="dark" text={`잠글 앱 ${new Set(locked.map((p) => lockedNames[p] ?? p)).size}개 잠김`} />
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl }}>
        <View style={{ width: 2 * (R + W), height: 2 * (R + W), alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={2 * (R + W)} height={2 * (R + W)} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={R + W} cy={R + W} r={R} stroke={color.surface} strokeWidth={W} fill="none" />
            <Circle cx={R + W} cy={R + W} r={R} stroke={color.good} strokeWidth={W} fill="none" strokeLinecap="round" strokeDasharray={`${C * p} ${C}`} />
          </Svg>
          <Mascot mood="focus" size={88} />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text v="label" c={color.inkSub}>남은 시간</Text>
          <Text v="hero" num>{`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`}</Text>
          <Text v="label" c={color.inkSub}>{focus?.task ?? nowTask}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          {SCENES.map((x) => (
            <Press key={x} label={`장면 ${x}`} onPress={() => setSoundPrefs({ scene: x })} style={{ height: 40, paddingHorizontal: space.l, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: scene === x ? color.accent : color.surface }}>
              <Text v="label" c={scene === x ? color.onAccent : color.ink}>{x}</Text>
            </Press>
          ))}
        </View>
        <Press label="집중 소리 고르기" onPress={() => setSheet(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, height: 40, paddingHorizontal: space.l, borderRadius: radius.pill, backgroundColor: color.surface }}>
          {sound ? <Volume2 size={18} color={color.ink} /> : <VolumeX size={18} color={color.inkSub} />}
          <Text v="label" c={sound ? color.ink : color.inkSub}>{sound ? LABEL[sound] : '소리 끔'}</Text>
        </Press>
      </View>
      <Button kind="ghost" title="그만하기" onPress={() => { endFocus(); fadeOutAmbient(800); router.back(); }} />
      <SoundSheet open={sheet} onClose={() => setSheet(false)} />
    </SafeAreaView>
  );
}
