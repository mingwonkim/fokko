// iOS: 스크린 타임 연결 — ① 허용 ② 측정할 앱(모든 앱) 고르기. 홈의 '연결이 필요해요' 카드와 온보딩에서 온다.
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { CheckCircle2, Hourglass, ListChecks } from 'lucide-react-native';
import { Button, Card, Screen, Text, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { isAuthorized, requestAuth, SEL } from '@/data/screentime';
import { syncIosLocks, useSettings } from '@/data/settings';

function Step({ n, title, body, done, Icon, children }: { n: number; title: string; body: string; done: boolean; Icon: typeof Hourglass; children?: React.ReactNode }) {
  return (
    <Card style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        {done ? <CheckCircle2 size={24} color={color.good} /> : <Icon size={24} color={color.accent} />}
        <Text v="bodyStrong" style={{ flex: 1 }}>{n}. {title}</Text>
      </View>
      <Text v="label" c={color.inkSub}>{body}</Text>
      {children}
    </Card>
  );
}

export default function IosSetup() {
  const [auth, setAuth] = useState(isAuthorized());
  const [failed, setFailed] = useState(false);
  const measured = (useSettings().iosPicked.measure ?? 0) > 0;
  const allow = async () => { const ok = await requestAuth(); setAuth(ok); setFailed(!ok); if (ok) syncIosLocks(true); };
  return (
    <Screen>
      <TopBar onBack={() => router.back()} />
      <Text v="title">스크린 타임 연결</Text>
      <Text v="body" c={color.inkSub}>iPhone은 스크린 타임으로 시간을 재고 앱을 잠가요. 어떤 앱을 얼마나 썼는지는 이 폰 밖으로 나가지 않아요.</Text>
      <Step n={1} title="스크린 타임 허용" body="뜨는 창에서 '계속'을 누르고 Face ID 또는 암호로 확인해요." done={auth} Icon={Hourglass}>
        {auth ? null : <Button kind="dark" title="허용하기" onPress={allow} />}
        {failed ? <Text v="label" c={color.warn}>허용이 안 됐어요. 설정 › 스크린 타임에서 Fokko를 켜거나, 보호자 암호가 걸려 있으면 보호자에게 부탁해 주세요.</Text> : null}
      </Step>
      <Step n={2} title="전체 사용 시간 재기" body="하루에 폰을 얼마나 썼는지 재려면 필요해요. 다음 화면 맨 위 '모든 앱 및 카테고리'를 체크해 주세요." done={measured} Icon={ListChecks}>
        <Button kind={measured ? 'soft' : 'dark'} title={measured ? '다시 고르기' : '고르러 가기'} disabled={!auth} onPress={() => router.push({ pathname: '/ios-pick', params: { id: SEL.measure } })} />
      </Step>
      <Text v="caption" c={color.inkFaint}>{"iPhone은 시간을 15~30분 단위로만 알려 줘서 '약 2시간'처럼 보여요."}</Text>
      {auth && measured ? <Button kind="dark" title="연결 완료" onPress={() => router.back()} /> : null}
    </Screen>
  );
}
