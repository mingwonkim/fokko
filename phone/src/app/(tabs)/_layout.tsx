import { Redirect, Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, Lock, Sun, BookMarked } from 'lucide-react-native';
import { Press, Text } from '@/ui/kit';
import { color, radius, size, space } from '@/ui/tokens';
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

function CapsuleBar({ state, navigateToTab }: { state: { index: number; routes: { name: string; key: string }[] }; navigateToTab: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: space.l, right: space.l, bottom: Math.max(insets.bottom, space.l) }}>
      <View style={{ height: size.tabBar, borderRadius: radius.pill, backgroundColor: color.surface, flexDirection: 'row', padding: 6, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
        {state.routes.map((r, i) => {
          const item = ITEMS.find((x) => x.name === r.name)!;
          const on = state.index === i;
          return (
            <View key={r.key} style={{ flex: 1 }}>
              <Press onPress={() => navigateToTab(r.key)} label={item.label} style={{ height: size.tabBar - 12, borderRadius: radius.pill, backgroundColor: on ? color.accentSoft : 'transparent', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <item.Icon size={20} color={on ? color.ink : color.inkFaint} strokeWidth={on ? 2.4 : 2} />
                <Text v="caption" c={on ? color.ink : color.inkFaint}>{item.label}</Text>
              </Press>
            </View>
          );
        })}
      </View>
    </View>
  );
}
