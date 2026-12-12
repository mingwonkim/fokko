import { router } from 'expo-router';
import { View } from 'react-native';
import { Compass } from 'lucide-react-native';
import { Button, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius } from '@/ui/tokens';
import { OpenSettingsButton, SafariStatus, SafariSteps, useSafariLastSeen } from '@/ui/SafariSetup';

export default function SafariGuide() {
  const lastSeen = useSafariLastSeen();
  return (
    <Screen bottomInset={40}>
      <TopBar onBack={() => router.back()} />
      <View style={{ width: 56, height: 56, borderRadius: radius.m, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Compass size={28} color={color.accentInk} />
      </View>
      <Text v="title">사파리에서도{'\n'}Fokko가 말려 줄게요</Text>
      <Text v="body" c={color.inkSub}>사파리로 쇼츠·릴스를 보거나 웹툰(네이버·카카오웹툰·카카오페이지)을 이어 볼 때 캐릭터가 나와요. 유튜브·인스타 앱 안은 iPhone이 막아 둬서 볼 수 없어요.</Text>
      <SafariSteps />
      <SafariStatus lastSeen={lastSeen} />
      <Text v="caption" c={color.inkFaint}>방문한 주소는 이 폰 안에서 횟수만 세고 저장하거나 보내지 않아요.</Text>
      <OpenSettingsButton />
      <Button kind="ghost" title="미리 보기" onPress={() => router.push('/nudge?kind=webtoon&safari=1')} />
    </Screen>
  );
}
