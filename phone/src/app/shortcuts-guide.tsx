// iOS (B) 빠른 앱 전환: 단축어 개인 자동화 '앱을 열 때 → Fokko에 앱 열림 알리기' 만드는 법.
// Fokko 가 자동화를 대신 만들 수는 없다(iOS 가 막음) → 한 번만 따라 하면 되게 단계를 짧게.
import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import { Button, Card, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { NUDGE_LEVELS, useSettings } from '@/data/settings';

const STEPS = [
  ['단축어 앱이 열리면 아래 ‘자동화’ 탭', '아래 버튼으로 바로 열 수 있어요.'],
  ['오른쪽 위 ＋ › 목록을 내려 ‘앱’', '안 보이면 위 검색창에 ‘앱’을 쳐요. 자동화가 처음이면 가운데 ‘새로운 자동화’예요.'],
  ['앱 ‘선택’에서 자주 여는 앱을 모두 체크', '유튜브·인스타그램·틱톡·웹툰 앱처럼. 한 자동화에 여러 개 넣어도 돼요.'],
  ['‘열림’ 체크 · ‘즉시 실행’ › 다음', '‘확인 후 실행’이면 매번 물어봐서 안 돼요. ‘실행될 때 알림’은 꺼 두세요.'],
  ['‘새로운 빈 자동화’ › 동작 검색에 ‘Fokko’', '‘Fokko에 앱 열림 알리기’를 누르고 오른쪽 위 완료(✓)를 누르면 끝.'],
] as const;

export default function ShortcutsGuide() {
  const { nudges } = useSettings();
  return (
    <Screen bottomInset={40}>
      <TopBar onBack={() => router.back()} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
        <Mascot mood="ask" size={84} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text v="title">앱 옮겨 다닐 때{'\n'}토끼 부르기</Text>
          <Text v="label" c={color.inkSub}>{`고른 앱을 1분에 ${NUDGE_LEVELS.hops[nudges.level]}번 넘게 열면 Fokko가 앞에 나와 한 번 물어봐요.`}</Text>
        </View>
      </View>
      <Card style={{ gap: space.l }}>
        {STEPS.map(([t, d], i) => (
          <View key={t} style={{ flexDirection: 'row', gap: space.m }}>
            <View style={{ width: 28, height: 28, borderRadius: radius.pill, backgroundColor: color.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text v="label" c={color.accentInk}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text v="bodyStrong">{t}</Text>
              <Text v="label" c={color.inkSub}>{d}</Text>
            </View>
          </View>
        ))}
      </Card>
      <Button kind="dark" title="단축어 앱 열기" onPress={() => Linking.openURL('shortcuts://')} />
      <Text v="label" c={color.inkSub}>헷갈리면 Fokko로 돌아와 다시 봐도 돼요. 하던 데서 이어져요.</Text>
      <Text v="caption" c={color.inkFaint}>iPhone은 앱 안 화면을 못 봐서, 앱을 몇 번 열었는지만 알 수 있어요. 이 기록은 폰 안에만 있고 10분 뒤 지워져요. 끄려면 단축어 앱에서 자동화를 지우거나 설정에서 이 항목을 꺼요.</Text>
    </Screen>
  );
}
