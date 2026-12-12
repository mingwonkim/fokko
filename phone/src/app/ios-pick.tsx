// iOS: 시스템 앱 고르기 화면 한 장(잠글 앱·공부 앱·측정 범위·쇼츠 앱·웹툰 앱). 앱 이름은 시스템만 알아서 Fokko 는 개수만 남긴다.
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { IosPicker } from '@/ui/IosPicker';
import { SEL, type SelId } from '@/data/screentime';
import { useSettings } from '@/data/settings';

export const PICK_COPY: Record<SelId, { title: string; body: string }> = {
  locked: { title: '잠글 앱 고르기', body: '하루 한계를 넘거나 잠금 시간·집중 중이면 이 앱들이 잠겨요.' },
  study: { title: '공부 앱 고르기', body: '고른 앱은 잠금 시간·한계·집중 중에도 열려요. 다만 쓴 시간은 하루 사용 시간에 같이 들어가요.' },
  measure: { title: '전체 사용 시간 재기', body: "하루에 폰을 얼마나 썼는지 재려면 필요해요. 맨 위 '모든 앱 및 카테고리'를 체크해 주세요." },
  shorts: { title: '쇼츠 보는 앱 고르기', body: '유튜브·인스타그램·틱톡처럼 짧은 영상을 보는 앱. 오늘 일정 시간을 넘길 때마다 토끼가 한 번 물어봐요.' },
  webtoon: { title: '웹툰 앱 고르기', body: '네이버웹툰·카카오웹툰·카카오페이지. 몇 화 봤는지는 알 수 없어서, 본 시간으로 어림해 물어봐요.' },
};

export default function IosPick() {
  const { id: raw } = useLocalSearchParams<{ id?: string }>();
  const id = (Object.values(SEL) as string[]).includes(raw ?? '') ? (raw as SelId) : SEL.locked;
  const n = useSettings().iosPicked[id] ?? 0;
  const copy = PICK_COPY[id];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: space.gutter, gap: space.s, paddingBottom: space.m }}>
        <TopBar onBack={() => router.back()} />
        <Text v="title">{copy.title}</Text>
        <Text v="body" c={color.inkSub}>{copy.body}</Text>
      </View>
      <View style={{ flex: 1, marginHorizontal: space.m, borderRadius: radius.l, overflow: 'hidden', backgroundColor: color.surface }}>
        <IosPicker id={id} />
      </View>
      <View style={{ paddingHorizontal: space.gutter, paddingTop: space.m, paddingBottom: space.s }}>
        {id === SEL.measure && n === 0 ? <Card tone="muted" style={{ padding: space.m, marginBottom: space.s }}><Text v="label" c={color.inkSub}>{"맨 위 '모든 앱 및 카테고리' 한 줄만 체크하면 돼요"}</Text></Card> : null}
        <Button kind="dark" title={n ? `${n}개 고름 · 완료` : '완료'} disabled={id === SEL.measure && n === 0} onPress={() => router.back()} />
      </View>
    </SafeAreaView>
  );
}
