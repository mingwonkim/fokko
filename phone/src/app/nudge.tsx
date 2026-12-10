// 캐릭터 개입 카드. Android는 접근성 오버레이로 다른 앱 위에, iOS는 Safari 확장이 웹 페이지 위에 같은 카드(HTML)를 띄운다.
// 이 화면은 미리보기: 뒤에 '다른 앱'을 흉내 낸 바탕을 깔고 카드를 올린다.
import { useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Button, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { nudges } from '@/data/fake';

type Kind = keyof typeof nudges;

function FakeApp({ kind, safari }: { kind: Kind; safari: boolean }) {
  const webtoon = kind === 'webtoon';
  return (
    <View style={{ flex: 1, backgroundColor: webtoon ? '#F2F2F2' : '#0E0E10' }}>
      {safari ? (
        <View style={{ paddingTop: 54, paddingBottom: 10, alignItems: 'center', backgroundColor: webtoon ? '#fff' : '#1A1A1D' }}>
          <View style={{ backgroundColor: webtoon ? '#EEE' : '#2A2A2E', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 }}>
            <Text v="caption" c={webtoon ? '#555' : '#BBB'}>{webtoon ? 'comic.naver.com' : 'youtube.com/shorts'}</Text>
          </View>
        </View>
      ) : null}
      {webtoon
        ? [0, 1, 2, 3].map((i) => <View key={i} style={{ height: 180, margin: 12, borderRadius: 6, backgroundColor: ['#D9E4EC', '#E8DCCF', '#DCE8DA', '#E6E0EC'][i] }} />)
        : <View style={{ flex: 1, margin: 14, marginTop: safari ? 8 : 60, borderRadius: 18, backgroundColor: '#2B2B31' }} />}
    </View>
  );
}

export default function Nudge() {
  const { kind = 'shortsReels', safari } = useLocalSearchParams<{ kind?: Kind; safari?: string }>();
  const n = nudges[kind] ?? nudges.shortsReels;
  useEffect(() => {
    // 8초 아무 동작 없으면 스스로 내려감(미리보기에서는 끔)
  }, []);
  return (
    <View style={{ flex: 1 }}>
      <FakeApp kind={kind} safari={safari === '1'} />
      <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.25)' }} />
      <Animated.View entering={SlideInDown.springify().damping(20)} exiting={SlideOutDown} style={{ position: 'absolute', left: 12, right: 12, bottom: 28 }}>
        <View style={{ position: 'absolute', top: -70, left: 24, zIndex: 1 }}><Mascot mood="worry" size={96} /></View>
        <View style={{ backgroundColor: color.surface, borderRadius: radius.xl, padding: space.xl, paddingTop: space.xxl, gap: space.l }}>
          <View style={{ gap: 4 }}>
            <Text v="caption" c={color.inkSub}>Fokko · {n.app}</Text>
            <Text v="heading">{n.line}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: space.s }}>
            <Button kind="soft" title="괜찮아, 계속" onPress={() => router.back()} style={{ flex: 1, paddingHorizontal: 0 }} />
            <Button kind="dark" title="그만할래" onPress={() => router.back()} style={{ flex: 1, paddingHorizontal: 0 }} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
