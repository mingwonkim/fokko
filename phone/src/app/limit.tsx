import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { Button, Chip, Press, Text } from '@/ui/kit';
import { color, radius, space, pastel } from '@/ui/tokens';
import { formatMinutes, LIMIT_LADDER } from '@/domain/rules';
import { updateSettings, useSettings } from '@/data/settings';

export default function LimitSheet() {
  const { limitMin } = useSettings();
  const [v, setV] = useState(limitMin);
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable accessibilityLabel="닫기" style={{ position: 'absolute', inset: 0, backgroundColor: color.scrim }} onPress={() => router.back()} />
      <Animated.View entering={SlideInDown.springify().damping(22)} style={{ backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.gutter, paddingBottom: 40, gap: space.l }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.line }} />
        <View style={{ gap: 4 }}>
          <Text v="heading">하루 한계</Text>
          <Text v="label" c={color.inkSub}>공부 앱과 집중 시간은 빼고 세요</Text>
        </View>
        <View style={{ gap: 2 }}>
          {LIMIT_LADDER.map((m) => {
            const on = m === v;
            return (
              <Press key={m} onPress={() => setV(m)} label={formatMinutes(m)} style={{ flexDirection: 'row', alignItems: 'center', height: 48, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: on ? pastel.sky.bg : 'transparent', gap: space.m }}>
                <Text v="bodyStrong" num c={on ? color.inkStrong : color.ink} style={{ flex: 1 }}>{formatMinutes(m)}</Text>
                {m === 180 ? <View><Chip text="추천" /></View> : null}
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 2, borderColor: on ? pastel.sky.strong : color.line, backgroundColor: color.surface }} />
              </Press>
            );
          })}
        </View>
        <Button kind="dark" title="이걸로 할게요" onPress={() => { updateSettings({ limitMin: v }); router.back(); }} />
      </Animated.View>
    </View>
  );
}
