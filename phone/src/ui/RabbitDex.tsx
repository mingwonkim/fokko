// 토끼 도감: 토끼 9장. 무료는 기본 토끼만, 나머지는 Fokko 플러스(누르면 결제 화면).
import { View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { Press, Text } from '@/ui/kit';
import { color, pastel, radius, space } from '@/ui/tokens';
import { Mascot, type Mood } from '@/mascot/Mascot';
import { canUse } from '@/domain/plus';
import { openPaywall } from '@/data/plus';
import { useSettings } from '@/data/settings';

const RABBITS: { mood: Mood; name: string }[] = [
  { mood: 'clear', name: '기본 토끼' }, { mood: 'focus', name: '집중 토끼' }, { mood: 'praise', name: '칭찬 토끼' },
  { mood: 'ask', name: '물어보는 토끼' }, { mood: 'worry', name: '걱정 토끼' }, { mood: 'yawn', name: '하품 토끼' },
  { mood: 'wobbly', name: '휘청 토끼' }, { mood: 'dizzy', name: '어질 토끼' }, { mood: 'reeling', name: '빙글 토끼' },
];
const FREE_RABBIT: Mood = 'clear';

export function RabbitDex() {
  const { plus } = useSettings();
  const all = canUse('allRabbits', plus);
  return (
    <View style={{ gap: space.m }}>
      <Text v="caption" c={color.inkFaint}>토끼 도감 {all ? RABBITS.length : 1} / {RABBITS.length}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
        {RABBITS.map((r) => {
          const open = all || r.mood === FREE_RABBIT;
          const cell = (
            <View style={{ aspectRatio: 1, borderRadius: radius.m, backgroundColor: open ? pastel.mint.bg : color.surface, borderWidth: 1, borderColor: open ? pastel.mint.edge : color.line, borderBottomWidth: 3, borderBottomColor: open ? pastel.mint.edge : color.edge, alignItems: 'center', justifyContent: 'center', gap: space.xs, padding: space.s }}>
              <View style={{ opacity: open ? 1 : 0.3 }}><Mascot mood={r.mood} size={64} breathe={false} /></View>
              {open ? null : <View style={{ position: 'absolute', top: space.s, right: space.s }}><Lock size={14} color={color.iconDim} strokeWidth={2} /></View>}
              <Text v="caption" c={open ? pastel.mint.ink : color.inkSub} center lines={1}>{r.name}</Text>
            </View>
          );
          return (
            <View key={r.mood} style={{ width: '30.5%' }}>
              {open ? cell : <Press onPress={() => openPaywall('allRabbits')} label={`${r.name} · 플러스로 열기`}>{cell}</Press>}
            </View>
          );
        })}
      </View>
    </View>
  );
}
