import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { color } from '@/ui/tokens';

export default function Root() {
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
      </Stack>
    </GestureHandlerRootView>
  );
}
