import { router } from 'expo-router';
import { View } from 'react-native';
import { Compass } from 'lucide-react-native';
import { Button, Card, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';

const STEPS = [
  ['설정 앱 › 앱 › Safari', '맨 아래 쪽에 있어요'],
  ['확장 프로그램 › Fokko', '켜기를 눌러요'],
  ['웹사이트 허용', 'youtube.com, instagram.com, comic.naver.com 세 곳만'],
];

export default function SafariGuide() {
  return (
    <Screen bottomInset={40}>
      <TopBar onBack={() => router.back()} />
      <View style={{ width: 56, height: 56, borderRadius: radius.m, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Compass size={28} color={color.accentInk} />
      </View>
      <Text v="title">사파리에서도{'\n'}Fokko가 말려 줄게요</Text>
      <Text v="body" c={color.inkSub}>사파리로 쇼츠·릴스를 보거나 네이버웹툰을 이어 볼 때 캐릭터가 나와요. 유튜브·인스타 앱 안은 iPhone이 막아 둬서 볼 수 없어요.</Text>
      <Card style={{ gap: space.l }}>
        {STEPS.map(([t, s], i) => (
          <View key={t} style={{ flexDirection: 'row', gap: space.m }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' }}><Text v="caption" c="#fff">{i + 1}</Text></View>
            <View style={{ flex: 1, gap: 2 }}><Text v="bodyStrong">{t}</Text><Text v="label" c={color.inkSub}>{s}</Text></View>
          </View>
        ))}
      </Card>
      <Text v="caption" c={color.inkFaint}>방문한 주소는 이 폰 안에서 횟수만 세고 저장하거나 보내지 않아요.</Text>
      <Button kind="dark" title="설정 열기" />
      <Button kind="ghost" title="미리 보기" onPress={() => router.push('/nudge?kind=webtoon&safari=1')} />
    </Screen>
  );
}
