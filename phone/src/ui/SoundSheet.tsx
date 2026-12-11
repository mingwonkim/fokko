// 집중 소리 고르기 — 지금 장면의 소리 · 집중 소음 · 끄기 + 볼륨(기존 앱 소리 시트와 같은 구성).
import { Modal, Pressable, View } from 'react-native';
import { Press, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { LABEL, NOISES, SCENE_SOUNDS, resolveSound, setSoundPrefs, useSoundPrefs, type SoundId } from '@/audio/ambient';

const VOLUMES = [0.2, 0.4, 0.6, 0.8, 1];

function Pill({ text, on, onPress }: { text: string; on: boolean; onPress: () => void }) {
  return (
    <Press label={text} onPress={onPress} style={{ height: 40, paddingHorizontal: space.l, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: on ? color.accent : color.bg }}>
      <Text v="label" c={on ? color.onAccent : color.ink}>{text}</Text>
    </Press>
  );
}

export function SoundSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = useSoundPrefs();
  const cur = resolveSound(p);
  const pick = (id: SoundId) => setSoundPrefs({ sound: id === SCENE_SOUNDS[p.scene][0] ? 'scene' : id });
  const group = (title: string, ids: SoundId[]) => (
    <View style={{ gap: space.s }}>
      <Text v="caption" c={color.inkSub}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {ids.map((id) => <Pill key={id} text={LABEL[id]} on={cur === id} onPress={() => pick(id)} />)}
      </View>
    </View>
  );
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="닫기" onPress={onClose} style={{ flex: 1, backgroundColor: color.scrim }} />
      <View style={{ backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.gutter, paddingBottom: space.xxxl + space.l, gap: space.l }}>
        <Text v="heading">집중 소리</Text>
        {group(`${p.scene}의 소리`, SCENE_SOUNDS[p.scene])}
        {group('집중 소음', NOISES)}
        <View style={{ flexDirection: 'row' }}><Pill text="끄기" on={p.sound === 'off'} onPress={() => setSoundPrefs({ sound: 'off' })} /></View>
        <View style={{ gap: space.s }}>
          <Text v="caption" c={color.inkSub}>볼륨</Text>
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {VOLUMES.map((v) => (
              <Press key={v} label={`볼륨 ${Math.round(v * 100)}%`} disabled={p.sound === 'off'} onPress={() => setSoundPrefs({ volume: v })}
                style={{ flex: 1, height: 32, borderRadius: radius.s, backgroundColor: p.sound !== 'off' && v <= p.volume + 0.001 ? color.good : color.surfaceMuted }}>
                <View />
              </Press>
            ))}
          </View>
        </View>
        <Text v="caption" c={color.inkFaint}>집중하는 동안에만 들려요. 다음 집중에도 기억돼요.</Text>
      </View>
    </Modal>
  );
}
