// Safari 확장 켜는 법(단계·연결 표시·설정 앱 열기). 설정 › 사파리 안내 화면과 아이폰 온보딩이 같이 쓴다.
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import { Button, Card, Text } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { FokkoSafari } from '../../modules/fokko-safari';

const STEPS = [
  ['설정 › 앱 › Safari', '앱 목록 아래쪽에 있어요'],
  ['확장 프로그램 › Fokko 켜기', "아래 '모든 웹사이트'를 허용해요"],
  ['또는 Safari 주소창 왼쪽 메뉴', '확장 프로그램 관리 › Fokko'],
];

/** 확장이 페이지에서 마지막으로 돈 시각(초, 공유 키체인). 0 이면 아직 한 번도 안 돎. */
export function useSafariLastSeen() {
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

/** Safari 확장 화면으로 바로 가는 공개 방법이 없다(App-prefs: 는 비공개라 심사 거절 위험) → 설정 앱의 Fokko 화면까지만 연다 */
export const openSettingsApp = () => { Linking.openSettings().catch(() => {}); };

export function SafariSteps() {
  return (
    <Card style={{ gap: space.l }}>
      {STEPS.map(([t, s], i) => (
        <View key={t} style={{ flexDirection: 'row', gap: space.m }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' }}><Text v="caption" c={color.onDark}>{i + 1}</Text></View>
          <View style={{ flex: 1, gap: 2 }}><Text v="bodyStrong">{t}</Text><Text v="label" c={color.inkSub}>{s}</Text></View>
        </View>
      ))}
      <Text v="caption" c={color.inkFaint}>{"'설정 앱 열기'를 누르면 설정의 Fokko 화면이 열려요. 왼쪽 위 ‹ 앱 을 눌러 Safari로 가요."}</Text>
    </Card>
  );
}

export function SafariStatus({ lastSeen }: { lastSeen: number }) {
  if (!FokkoSafari) return null;
  return (
    <Card tone="muted" style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
        {lastSeen ? <CheckCircle2 size={18} color={color.good} /> : null}
        <Text v="bodyStrong">{lastSeen ? 'Safari 확장 연결됨' : 'Safari 확장 아직 연결 안 됨'}</Text>
      </View>
      <Text v="label" c={color.inkSub}>{lastSeen ? `유튜브·웹툰 페이지에서 마지막으로 동작: ${ago(lastSeen)}` : '확장을 켜고 Safari로 유튜브를 한 번 열면 여기 표시돼요.'}</Text>
    </Card>
  );
}

export function OpenSettingsButton() {
  return <Button kind="dark" title="설정 앱 열기" onPress={openSettingsApp} />;
}
