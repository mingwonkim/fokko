import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { color } from '@/ui/tokens';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import { rescheduleMotivation } from '@/data/notify';
import { syncIosLocks } from '@/data/settings';
import { iosScreenTime, takePendingNudge } from '@/data/screentime';

/** iOS: 앞으로 올 때마다 감시를 다시 맞추고, 단축어 동작이 남긴 '빠른 앱 전환'이 있으면 토끼 카드를 띄운다 */
function useIosForeground() {
  useEffect(() => {
    if (!iosScreenTime) return;
    const check = () => {
      syncIosLocks();
      const n = takePendingNudge();
      if (n) router.push({ pathname: '/nudge', params: { kind: n.kind, app: n.app || 'ios' } });
    };
    check();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); });
    return () => sub.remove();
  }, []);
}

export default function Root() {
  useEffect(() => { rescheduleMotivation().catch(() => {}); }, []); // 하루 한마디 알림 7일치 다시 걸기
  useIosForeground();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="limit" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        <Stack.Screen name="intervene" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="nudge" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="focus-start" options={{ presentation: 'modal' }} />
        <Stack.Screen name="warmup" options={{ presentation: 'fullScreenModal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
