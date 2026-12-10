import { useState } from 'react';
import { router } from 'expo-router';
import { Switch, View } from 'react-native';
import { Card, Chip, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';

const ITEMS = [
  { id: 'afterLimit', title: '한계·잠금 시간 뒤 앱 열 때', sub: '잠긴 앱을 열면 숨 한 번 쉬고 물어봐요', on: true },
  { id: 'appHopping', title: '앱을 너무 빠르게 옮길 때', sub: '1분에 5번 넘게 바꾸면', on: false },
  { id: 'videoSkipping', title: '유튜브 영상을 계속 넘길 때', sub: '10분에 6개 넘게', on: false, lab: true },
  { id: 'shortsReels', title: '쇼츠·릴스를 볼 때', sub: '3분 넘게 이어 보면', on: true, lab: true },
  { id: 'webtoon', title: '웹툰을 이어 볼 때', sub: '3화 연속(10분 안에 다음 화) · 네이버·카카오웹툰·카카오페이지', on: true, lab: true },
];

export default function NudgeSettings() {
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(ITEMS.map((i) => [i.id, i.on])));
  const [level, setLevel] = useState(1);
  return (
    <Screen bottomInset={40}>
      <TopBar onBack={() => router.back()} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
        <Mascot mood="ask" size={84} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text v="title">캐릭터가 말려 주기</Text>
          <Text v="label" c={color.inkSub}>무심코 빠질 때 한 번 물어봐요. 언제든 끌 수 있어요.</Text>
        </View>
      </View>
      <Card style={{ paddingVertical: space.xs }}>
        {ITEMS.map((i, n) => (
          <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderBottomWidth: n < ITEMS.length - 1 ? 1 : 0, borderBottomColor: color.line }}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
                <Text v="bodyStrong">{i.title}</Text>
                {i.lab ? <Chip text="실험" tone="warn" /> : null}
              </View>
              <Text v="label" c={color.inkSub}>{i.sub}</Text>
            </View>
            <Switch value={on[i.id]} onValueChange={(v) => setOn({ ...on, [i.id]: v })} trackColor={{ true: color.accent, false: color.line }} thumbColor="#fff" {...({ activeThumbColor: '#fff' } as object)} />
          </View>
        ))}
      </Card>
      <View style={{ gap: space.s }}>
        <Text v="label" c={color.inkSub}>얼마나 자주</Text>
        <View style={{ flexDirection: 'row', backgroundColor: color.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
          {['느슨하게', '보통', '엄격하게'].map((t, i) => (
            <View key={t} style={{ flex: 1 }}>
              <Press label={t} onPress={() => setLevel(i)} style={{ height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: level === i ? color.surface : 'transparent' }}>
                <Text v="label" c={level === i ? color.ink : color.inkSub}>{t}</Text>
              </Press>
            </View>
          ))}
        </View>
      </View>
      <Card tone="muted" style={{ gap: 4 }}>
        <Text v="label" c={color.inkSub}>{"'실험' 항목은 그 앱 화면에서 쇼츠·회차 화면인지만 확인해요. 본 내용은 저장하지도, 보내지도 않아요."}</Text>
      </Card>
      <Press onPress={() => router.push('/safari-guide')} label="iPhone 사파리 확장 안내">
        <Text v="label" c={color.accentInk}>iPhone을 쓰나요? 사파리 확장 켜는 법 →</Text>
      </Press>
    </Screen>
  );
}
