import { Redirect, Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookIcon, LockIcon, NoteIcon, TodayIcon } from '@/ui/props';
import { Press, Text } from '@/ui/kit';
import { color, radius, size, space } from '@/ui/tokens';
import { useSettings } from '@/data/settings';
import { FokkoUsage } from '../../../modules/fokko-usage';
import { iosScreenTime } from '@/data/screentime';

const ITEMS = [
  { name: 'index', label: '오늘', Icon: TodayIcon },
  { name: 'lock', label: '잠금', Icon: LockIcon },
  { name: 'stats', label: '기록', Icon: NoteIcon },
  { name: 'friends', label: '도감', Icon: BookIcon },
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

// 아래에 뜬 흰 캡슐 탭바. v5: 네 칸 같은 폭, 마당 소품 아이콘 위·이름 아래. 선택은 아이콘 색이 차고 이름이 굵어지며 아래 작은 점.
function CapsuleBar({ state, navigateToTab }: { state: { index: number; routes: { name: string; key: string }[] }; navigateToTab: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: space.l, right: space.l, bottom: Math.max(insets.bottom, space.m) + space.xs, height: size.tabBar + 10, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line, borderBottomWidth: 3, borderBottomColor: color.edge, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
      {state.routes.map((r, i) => {
        const item = ITEMS.find((x) => x.name === r.name)!;
        const on = state.index === i;
        return (
          <View key={r.key} style={{ flex: 1 }} accessibilityState={{ selected: on }}>
            <Press onPress={() => navigateToTab(r.key)} label={item.label} style={st.item}>
              <item.Icon on={on} />
              <Text v="caption" c={on ? color.inkStrong : color.inkSub} style={{ fontWeight: on ? '800' : '600' }}>{item.label}</Text>
              <View style={[st.dot, { backgroundColor: on ? color.accent : 'transparent' }]} />
            </Press>
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  item: { height: 58, alignItems: 'center', justifyContent: 'center', gap: 1 },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
