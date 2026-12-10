import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen } from 'lucide-react-native';
import { Button, Card, Text } from '@/ui/kit';
import { color, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';

export default function LimitReached() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: stateTint.asleep, padding: space.gutter }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.l }}>
        <Mascot mood="asleep" size={180} />
        <Text v="title" center>“오늘은 여기까지. 내일 또 보자.”</Text>
        <Text v="body" c={color.inkSub} center>3시간을 다 썼어요. 잠긴 앱은 자정에 다시 열려요.</Text>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, alignSelf: 'stretch' }}>
          <BookOpen size={20} color={color.good} />
          <Text v="label" style={{ flex: 1 }}>공부 앱 3개는 그대로 열려 있어요</Text>
        </Card>
      </View>
      <View style={{ gap: space.s }}>
        <Button kind="dark" title="집중 시작" onPress={() => router.replace('/focus')} />
        <Button kind="ghost" title="공부 앱 보기" onPress={() => router.replace('/study-apps')} />
      </View>
    </SafeAreaView>
  );
}
