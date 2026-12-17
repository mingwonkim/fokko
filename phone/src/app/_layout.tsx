import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { color } from '@/ui/tokens';
import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import { rescheduleMotivation } from '@/data/notify';
import { getSettings, settleStreak, syncIosLocks } from '@/data/settings';
import { iosScreenTime, takePendingNudge } from '@/data/screentime';
import { refreshPlus } from '@/data/plus';
import { refreshChallenge } from '@/data/challenge';
import { unseen } from '@/domain/challenge';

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

/** Fokko 플러스 권한: 시작할 때·앞으로 올 때마다 스토어에서 다시 본다(구독 만료·결제 승인 반영) */
function usePlusRefresh() {
  useEffect(() => {
    // 챌린지: 도장·판정을 맞추고, 새 결과(성공·방어권 씀·끝)가 있으면 챌린지 화면으로 알려 준다
    const challenge = () => refreshChallenge().then(() => {
      if (unseen(getSettings().challenge).length) router.push('/challenge');
      return rescheduleMotivation();
    }).catch(() => {});
    const check = () => { refreshPlus(); void challenge(); };
    check();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); });
    return () => sub.remove();
  }, []);
}

export default function Root() {
  useEffect(() => { rescheduleMotivation().catch(() => {}); }, []); // 하루 한마디 알림 7일치 다시 걸기
  useEffect(() => settleStreak(), []); // 연속 집중: 빠진 날 프리즈로 메우기
  usePlusRefresh();
  useIosForeground();
  // v6 A2: 숫자 Fraunces, 한마디·제목 고운바탕(한글 2350자+앱 문구로 줄인 파일). 다 읽을 때까지 시작 화면 유지.
  const [fontsReady] = useFonts({
    'Fraunces-Light': require('../../assets/fonts/Fraunces-Light.ttf'),
    'Fraunces-Regular': require('../../assets/fonts/Fraunces-Regular.ttf'),
    'GowunBatang-Regular': require('../../assets/fonts/GowunBatang-Regular.ttf'),
    'GowunBatang-Bold': require('../../assets/fonts/GowunBatang-Bold.ttf'),
  });
  if (!fontsReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="limit" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        <Stack.Screen name="intervene" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="nudge" options={{ presentation: 'transparentModal', animation: 'fade' }} />
        <Stack.Screen name="focus" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="focus-start" options={{ presentation: 'modal' }} />
        <Stack.Screen name="warmup" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
        <Stack.Screen name="challenge" options={{ presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
