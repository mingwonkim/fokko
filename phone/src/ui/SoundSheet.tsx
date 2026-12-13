// 집중 장면·소리 고르기 — 장면 · 지금 장면의 소리 · 집중 소음 · 끄기 + 볼륨(기존 앱 소리 시트와 같은 구성).
import type { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { Press, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { LABEL, NOISES, SCENES, SCENE_SOUNDS, resolveSound, setSoundPrefs, useSoundPrefs, type SoundId } from '@/audio/ambient';

const VOLUMES = [0.2, 0.4, 0.6, 0.8, 1];

function Pill({ text, on, onPress }: { text: string; on: boolean; onPress: () => void }) {
  return (
    <Press label={text} onPress={onPress} style={{ height: 40, paddingHorizontal: space.l, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: on ? color.calm : color.surfaceMuted }}>
      <Text v="label" c={on ? color.inkStrong : color.ink} style={on ? { fontWeight: '700' } : undefined}>{text}</Text>
    </Press>
  );
}

export function SoundSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = useSoundPrefs();
  const cur = resolveSound(p);
  const pick = (id: SoundId) => setSoundPrefs({ sound: id === SCENE_SOUNDS[p.scene][0] ? 'scene' : id });
  const group = (title: string, ids: SoundId[], extra?: ReactNode) => (
    <View style={{ gap: space.s }}>
      <Text v="caption" c={color.inkSub}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {ids.map((id) => <Pill key={id} text={LABEL[id]} on={cur === id} onPress={() => pick(id)} />)}
        {extra}
      </View>
    </View>
  );
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: color.scrim }}>
      <Pressable accessibilityLabel="닫기" onPress={onClose} style={{ flex: 1 }} />
      <View style={{ backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.gutter, paddingBottom: space.xxxl + space.l, gap: space.l }}>
        <Text v="heading">장면과 소리</Text>
        <View style={{ gap: space.s }}>
          <Text v="caption" c={color.inkSub}>장면</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {SCENES.map((x) => <Pill key={x} text={x} on={p.scene === x} onPress={() => setSoundPrefs({ scene: x })} />)}
          </View>
        </View>
        {group(`${p.scene}의 소리`, SCENE_SOUNDS[p.scene])}
        {group('집중 소음', NOISES, <Pill text="끄기" on={p.sound === 'off'} onPress={() => setSoundPrefs({ sound: 'off' })} />)}
        <View style={{ gap: space.s }}>
          <Text v="caption" c={color.inkSub}>볼륨</Text>
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {VOLUMES.map((v) => (
              <View key={v} style={{ flex: 1 }}>
                <Press label={`볼륨 ${Math.round(v * 100)}%`} disabled={p.sound === 'off'} onPress={() => setSoundPrefs({ volume: v })}
                  style={{ height: 32, justifyContent: 'center' }}>
                  <View style={{ height: 10, borderRadius: radius.pill, backgroundColor: p.sound !== 'off' && v <= p.volume + 0.001 ? color.accent : color.surfaceMuted }} />
                </Press>
              </View>
            ))}
          </View>
        </View>
        <Text v="caption" c={color.inkFaint}>집중하는 동안에만 들려요. 다음 집중에도 기억돼요.</Text>
      </View>
      </View>
    </Modal>
  );
}
