import { Card, Press, Text } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { openAccessibilitySettings, useAccessibilityState } from '@/data/settings';

/** 'Fokko 앱 잠금'(접근성 서비스)이 꺼져 있으면 잠금·말려 주기가 안 된다는 안내. 켜져 있거나 Android 가 아니면 안 보임. */
export function AccessibilityCard() {
  const a11y = useAccessibilityState();
  if (a11y !== 'off' && a11y !== 'stalled') return null;
  const stalled = a11y === 'stalled';
  return (
    <Press onPress={openAccessibilitySettings} label="앱 잠금 켜기">
      <Card tone="dark" style={{ gap: space.xs }}>
        <Text v="bodyStrong" c={color.onDark}>{stalled ? '“Fokko 앱 잠금”이 멈춰 있어 지금은 앱이 잠기지 않아요' : '“Fokko 앱 잠금”이 꺼져 있어 지금은 앱이 잠기지 않아요'}</Text>
        <Text v="label" c={color.inkFaint}>{stalled ? '앱을 업데이트한 뒤 가끔 이래요. 설정 → 접근성 → Fokko 앱 잠금을 껐다가 다시 켜 주세요.' : '설정 → 접근성 → 설치된 앱 → Fokko 앱 잠금을 켜 주세요.'} 앞에 뜬 앱 이름을 보고, 말려 주기(실험)를 켜면 유튜브·인스타에서 쇼츠 화면인지도 봐요. 본 내용은 저장하거나 보내지 않아요.</Text>
      </Card>
    </Press>
  );
}
