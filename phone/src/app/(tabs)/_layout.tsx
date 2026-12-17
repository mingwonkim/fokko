import { Redirect, Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart3, BookOpen, House, Lock } from 'lucide-react-native';
import { Press, Text } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { useSettings } from '@/data/settings';
import { FokkoUsage } from '../../../modules/fokko-usage';
import { iosScreenTime } from '@/data/screentime';

const ITEMS = [
  { name: 'index', label: '오늘', Icon: House },
  { name: 'lock', label: '잠금', Icon: Lock },
  { name: 'stats', label: '기록', Icon: BarChart3 },
  { name: 'friends', label: '도감', Icon: BookOpen },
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

// v6: 바탕과 같은 크림 띠 + 위 1px 선, 얇은 선 아이콘. 선택은 남색(아이콘·이름), 나머지는 흐린 먹색.
function CapsuleBar({ state, navigateToTab }: { state: { index: number; routes: { name: string; key: string }[] }; navigateToTab: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(insets.bottom, space.s), paddingTop: space.xs, backgroundColor: color.bg, borderTopWidth: 1, borderTopColor: color.line, flexDirection: 'row', paddingHorizontal: space.m }}>
      {state.routes.map((r, i) => {
        const item = ITEMS.find((x) => x.name === r.name)!;
        const on = state.index === i;
        return (
          <View key={r.key} style={{ flex: 1 }} accessibilityState={{ selected: on }}>
            <Press onPress={() => navigateToTab(r.key)} label={item.label} style={st.item}>
              <item.Icon size={23} color={on ? color.accent : color.iconDim} strokeWidth={1.6} />
              <Text v="caption" c={on ? color.accent : color.iconDim} style={{ fontSize: 11, fontWeight: on ? '600' : '500' }}>{item.label}</Text>
            </Press>
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  item: { height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
});
