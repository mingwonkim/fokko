import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Screen, Text, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { useSettings } from '@/data/settings';
import { canUse } from '@/domain/plus';
import { PlusCard } from '@/ui/PlusCard';
import { OpenSettingsButton, SafariStatus, SafariSteps, useSafariLastSeen } from '@/ui/SafariSetup';

export default function SafariGuide() {
  const lastSeen = useSafariLastSeen();
  const { plus } = useSettings();
  return (
    <Screen bottomInset={24} footer={<>
      <OpenSettingsButton />
      <Button kind="ghost" title="미리 보기" onPress={() => router.push('/nudge?kind=webtoon&safari=1')} />
    </>}>
      <TopBar onBack={() => router.back()} />
      <View style={{ gap: space.m }}>
        <Text v="title">사파리에서도{'\n'}Fokko가 말려 줄게요</Text>
        <Text v="label" c={color.inkSub}>사파리로 쇼츠·릴스나 웹툰을 이어 볼 때 토끼가 나와요.</Text>
      </View>
      {canUse('safari', plus) ? null : <PlusCard feature="safari" text="Safari에서 말려 주기는 Fokko 플러스예요. 켜 두면 플러스를 시작하는 순간부터 카드가 떠요." />}
      <SafariSteps />
      <SafariStatus lastSeen={lastSeen} />
      <Text v="caption" c={color.inkFaint}>유튜브·인스타 앱 안은 iPhone이 막아 둬서 볼 수 없어요. 방문한 주소는 이 폰 안에서 횟수만 세고 저장하거나 보내지 않아요.</Text>
    </Screen>
  );
}
