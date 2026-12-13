// 플러스 기능 자리에 놓는 작은 안내 칸(분홍 파스텔) — 누르면 결제 화면.
import { View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { Card, Press, Text } from '@/ui/kit';
import { pastel, space } from '@/ui/tokens';
import { TRIAL_DAYS, type PlusFeature } from '@/domain/plus';
import { openPaywall } from '@/data/plus';

export function PlusCard({ feature, text }: { feature: PlusFeature; text: string }) {
  return (
    <Press onPress={() => openPaywall(feature)} label={`Fokko 플러스. ${text}`}>
      <Card tint="blush" style={{ gap: space.s }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Sparkles size={14} color={pastel.blush.ink} strokeWidth={2.2} />
          <Text v="caption" c={pastel.blush.ink} style={{ fontWeight: '800' }}>Fokko 플러스</Text>
        </View>
        <Text v="label">{text}</Text>
        <Text v="label" c={pastel.blush.ink} style={{ fontWeight: '700' }}>{TRIAL_DAYS}일 무료로 써 보기 →</Text>
      </Card>
    </Press>
  );
}
