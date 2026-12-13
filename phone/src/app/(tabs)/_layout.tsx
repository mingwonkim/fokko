import { Redirect, Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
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

// 라이트: 아래에 뜬 흰 캡슐 탭바. 선택된 칸은 연한 슬레이트 알약(아이콘+글자 가로), 나머지는 아이콘 위·글자 아래.
function CapsuleBar({ state, navigateToTab }: { state: { index: number; routes: { name: string; key: string }[] }; navigateToTab: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: space.l, right: space.l, bottom: Math.max(insets.bottom, space.m) + space.xs, height: size.tabBar + 6, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line, borderBottomWidth: 3, borderBottomColor: color.edge, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
      {state.routes.map((r, i) => {
        const item = ITEMS.find((x) => x.name === r.name)!;
        const on = state.index === i;
        return (
          <View key={r.key} style={{ flex: on ? 1.3 : 1 }}>
            <Press onPress={() => navigateToTab(r.key)} label={item.label} style={on ? st.on : st.off}>
              <item.Icon size={22} color={on ? color.inkStrong : color.inkSub} strokeWidth={2.2} />
              <Text v={on ? 'label' : 'micro'} c={on ? color.inkStrong : color.inkSub} style={on ? { fontWeight: '800' } : { letterSpacing: 0, fontWeight: '700' }}>{item.label}</Text>
            </Press>
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  on: { height: 44, borderRadius: 22, backgroundColor: color.calm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  off: { height: 48, alignItems: 'center', justifyContent: 'center', gap: 1 },
});
