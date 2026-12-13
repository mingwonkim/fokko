// 캐릭터 개입 카드. Android는 접근성 오버레이로 다른 앱 위에, iOS는 Safari 확장이 웹 페이지 위에 같은 카드(HTML)를 띄운다.
// 이 화면은 미리보기: 뒤에 '다른 앱'을 흉내 낸 바탕을 깔고 카드를 올린다.
import { useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { BackHandler, Platform, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown, ZoomIn } from 'react-native-reanimated';
import { Button, Text } from '@/ui/kit';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, radius, space, pastel } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { nudges } from '@/data/fake';
import { NUDGE_LEVELS, useSettings } from '@/data/settings';
import { lineOf } from '@/domain/motivation';

type Kind = keyof typeof nudges;
const APP_NAMES: Record<string, string> = { 'com.google.android.youtube': '유튜브', 'com.instagram.android': '인스타그램', 'com.nhn.android.webtoon': '네이버웹툰', 'com.kakao.page': '카카오페이지', 'com.kakaoent.kakaowebtoon': '카카오웹툰' };

function FakeApp({ kind, safari }: { kind: Kind; safari: boolean }) {
  const webtoon = kind === 'webtoon';
  return (
    <View style={{ flex: 1, backgroundColor: webtoon ? '#F2F2F2' : '#E4E7EE' }}>
      {safari ? (
        <View style={{ paddingTop: 54, paddingBottom: 10, alignItems: 'center', backgroundColor: webtoon ? '#fff' : '#F1F2F6' }}>
          <View style={{ backgroundColor: webtoon ? '#EEE' : '#E4E7EE', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 }}>
            <Text v="caption" c={webtoon ? '#555' : '#667085'}>{webtoon ? 'comic.naver.com' : 'youtube.com/shorts'}</Text>
          </View>
        </View>
      ) : null}
      {webtoon
        ? [0, 1, 2, 3].map((i) => <View key={i} style={{ height: 180, margin: 12, borderRadius: 6, backgroundColor: ['#D9E4EC', '#E8DCCF', '#DCE8DA', '#E6E0EC'][i] }} />)
        : <View style={{ flex: 1, margin: 14, marginTop: safari ? 8 : 60, borderRadius: 18, backgroundColor: '#D5D9E3' }} />}
    </View>
  );
}

export default function Nudge() {
  const { kind = 'shortsReels', safari, app } = useLocalSearchParams<{ kind?: Kind; safari?: string; app?: string }>();
  const { nudges: cfg } = useSettings();
  const live = !!app; // 접근성 서비스가 다른 앱 위로 띄운 실제 개입
  const lines: Record<Kind, string> = {
    shortsReels: `쇼츠 ${NUDGE_LEVELS.shortsMin[cfg.level]}분째야. 한숨 돌릴까?`,
    webtoon: `벌써 ${cfg.webtoonEps}화째야. 여기서 쉬어 갈까?`,
    appHopping: `1분에 앱을 ${NUDGE_LEVELS.hops[cfg.level]}번 옮겼어. 뭐 찾는 중이야?`,
    videoSkipping: `영상을 ${NUDGE_LEVELS.videos[cfg.level]}개째 넘기고 있어. 하나만 골라 볼래?`,
    afterLimit: nudges.afterLimit.line,
  };
  const n = { app: live && kind !== 'appHopping' ? APP_NAMES[app!] ?? '다른 앱' : (nudges[kind] ?? nudges.shortsReels).app, line: lines[kind] ?? lines.shortsReels };
  // 계속 볼래: Fokko 를 닫아 보던 앱으로 돌아간다. 그만할래: Fokko 홈으로.
  // iOS 는 다른 앱으로 되돌려 보낼 수 없다 → 카드만 닫는다(왼쪽 위 '◀ 앱 이름'으로 돌아감)
  const keepGoing = () => (live && Platform.OS === 'android' ? BackHandler.exitApp() : router.back());
  const stop = () => (live ? router.replace('/') : router.back());
  const insets = useSafeAreaInsets();
  useEffect(() => {
    // 8초 아무 동작 없으면 스스로 내려감(미리보기에서는 끔)
  }, []);
  return (
    <View style={{ flex: 1 }}>
      {live ? <View style={{ flex: 1, backgroundColor: color.bg }} /> : <FakeApp kind={kind} safari={safari === '1'} />}
      <View style={{ position: 'absolute', inset: 0, backgroundColor: color.scrim }} />
      {/* 바닥에 붙은 시트(위만 둥글게) + 시트 윗변에 올라선 토끼 */}
      <Animated.View entering={SlideInDown.springify().damping(20)} exiting={SlideOutDown} style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Animated.View entering={ZoomIn.springify().damping(10).delay(120)} style={{ position: 'absolute', top: -78, left: space.xxl, zIndex: 1 }}><Mascot mood="worry" size={88} /></Animated.View>
        <View style={{ backgroundColor: pastel.sky.bg, borderTopLeftRadius: radius.m, borderTopRightRadius: radius.m, padding: space.xxl, paddingTop: space.xxxl, paddingBottom: insets.bottom + space.l, gap: space.xxl }}>
          <View style={{ gap: space.m }}>
            <Text v="caption" c={pastel.sky.ink} style={{ fontWeight: '700' }}>Fokko · {n.app}</Text>
            <Text v="heading" style={{ fontSize: 22, lineHeight: 30 }}>{n.line}</Text>
            <Text v="label" c={color.inkSub}>{lineOf(kind === 'afterLimit' ? 'limit' : 'beforeFocus')}</Text>
          </View>
          <View style={{ gap: space.xs }}>
            <Button kind="dark" title="그만할래" onPress={stop} />
            <Button kind="ghost" title="계속 볼래" onPress={keepGoing} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
