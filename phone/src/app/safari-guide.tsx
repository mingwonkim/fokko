import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, View } from 'react-native';
import { Compass } from 'lucide-react-native';
import { Button, Card, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { FokkoSafari } from '../../modules/fokko-safari';

const STEPS = [
  ['설정 앱 › 앱 › Safari', '맨 아래 쪽에 있어요'],
  ['확장 프로그램 › Fokko', '켜기를 눌러요'],
  ['웹사이트 허용', '유튜브·인스타·웹툰(네이버·카카오) 사이트만'],
];

/** 확장이 페이지에서 마지막으로 돈 시각(초). 0 이면 아직 한 번도 안 돎. */
function useSafariLastSeen() {
  const [at, setAt] = useState(0);
  useFocusEffect(useCallback(() => {
    const read = () => setAt(FokkoSafari?.getLastSeen() ?? 0);
    read();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && read());
    return () => sub.remove();
  }, []));
  return at;
}

function ago(sec: number) {
  const min = Math.floor((Date.now() / 1000 - sec) / 60);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 60 / 24)}일 전`;
}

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
      <Card style={{ gap: space.l }}>
        {STEPS.map(([t, s], i) => (
          <View key={t} style={{ flexDirection: 'row', gap: space.m }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' }}><Text v="caption" c="#fff">{i + 1}</Text></View>
            <View style={{ flex: 1, gap: 2 }}><Text v="bodyStrong">{t}</Text><Text v="label" c={color.inkSub}>{s}</Text></View>
          </View>
        ))}
      </Card>
      {FokkoSafari ? (
        <Card tone="muted" style={{ gap: 4 }}>
          <Text v="bodyStrong">{lastSeen ? 'Safari 확장 연결됨' : 'Safari 확장 아직 연결 안 됨'}</Text>
          <Text v="label" c={color.inkSub}>{lastSeen ? `유튜브·웹툰 페이지에서 마지막으로 동작: ${ago(lastSeen)}` : '확장을 켜고 웹사이트를 허용한 뒤 Safari로 유튜브를 한 번 열어 보세요.'}</Text>
        </Card>
      ) : null}
      <Text v="caption" c={color.inkFaint}>방문한 주소는 이 폰 안에서 횟수만 세고 저장하거나 보내지 않아요.</Text>
      <Button kind="dark" title="설정 열기" />
      <Button kind="ghost" title="미리 보기" onPress={() => router.push('/nudge?kind=webtoon&safari=1')} />
    </Screen>
  );
}
