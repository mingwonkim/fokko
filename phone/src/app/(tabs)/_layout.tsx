import { Redirect, Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, Lock, Sun, BookMarked } from 'lucide-react-native';
import { Press, Text } from '@/ui/kit';
import { color, size } from '@/ui/tokens';
import { useSettings } from '@/data/settings';
import { FokkoUsage } from '../../../modules/fokko-usage';
import { iosScreenTime } from '@/data/screentime';

const ITEMS = [
  { name: 'index', label: '오늘', Icon: Sun },
  { name: 'lock', label: '잠금', Icon: Lock },
  { name: 'stats', label: '기록', Icon: BarChart3 },
  { name: 'friends', label: '도감', Icon: BookMarked },
] as const;

export default function TabsLayout() {
  const { onboarded } = useSettings();
  // 실제 기기(Android)에서 처음 열면 온보딩부터. 시안(웹·iOS)은 바로 탭.
  if ((FokkoUsage || iosScreenTime) && !onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <CapsuleBar {...p} />}>
      {ITEMS.map((i) => <Tabs.Screen key={i.name} name={i.name} options={{ title: i.label }} />)}
    </Tabs>
  );
}

// 설계서 2절: 불투명 남색 탭바, 4등분, 선택은 밝은 글자 + 짧은 밑줄(180ms 이동).
function CapsuleBar({ state, navigateToTab }: { state: { index: number; routes: { name: string; key: string }[] }; navigateToTab: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const cell = w / state.routes.length;
  const x = useSharedValue(0);
  const reduce = useReducedMotion();
  useEffect(() => { x.value = reduce ? state.index * cell : withTiming(state.index * cell, { duration: 180 }); }, [state.index, cell, reduce, x]);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: x.value + cell / 2 - 12 }] }));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom, backgroundColor: color.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hair }}>
      <Animated.View style={[{ position: 'absolute', top: 0, width: 24, height: 2, borderRadius: 1, backgroundColor: color.ink }, bar]} />
      <View style={{ height: size.tabBar, flexDirection: 'row' }}>
        {state.routes.map((r, i) => {
          const item = ITEMS.find((x) => x.name === r.name)!;
          const on = state.index === i;
          return (
            <View key={r.key} style={{ flex: 1 }}>
              <Press onPress={() => navigateToTab(r.key)} label={item.label} style={{ height: size.tabBar, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <item.Icon size={22} color={on ? color.ink : color.inkFaint} strokeWidth={1.75} />
                <Text v="caption" c={on ? color.ink : color.inkFaint}>{item.label}</Text>
              </Press>
            </View>
          );
        })}
      </View>
    </View>
  );
}
