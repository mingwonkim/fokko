// 개발용: 1차안 화면 목록(스크린샷·검토용).
import { router, type Href } from 'expo-router';
import { Row, Screen, Text } from '@/ui/kit';

const LINKS: [string, Href][] = [
  ['온보딩', '/onboarding'], ['오늘', '/'], ['잠금', '/lock'], ['기록', '/stats'], ['도감', '/friends'],
  ['집중', '/focus'], ['하루 한계', '/limit'], ['잠금 시간 편집', '/schedule'], ['공부 앱 고르기', '/study-apps'],
  ['개입 화면', '/intervene'], ['개입 카드 쇼츠', '/nudge?kind=shortsReels'], ['개입 카드 웹툰(사파리)', '/nudge?kind=webtoon&safari=1'],
  ['한계 도달', '/limit-reached'], ['말려 주기 설정', '/nudge-settings'], ['사파리 확장 안내', '/safari-guide'],
];

export default function Gallery() {
  return (
    <Screen>
      <Text v="title">1차안 화면</Text>
      {LINKS.map(([t, h]) => <Row key={t} title={t} onPress={() => router.push(h)} />)}
    </Screen>
  );
}
