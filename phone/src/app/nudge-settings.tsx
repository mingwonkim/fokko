import { router } from 'expo-router';
import { Switch, View } from 'react-native';
import { Card, Chip, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { fmtTime, NUDGE_LEVELS, updateSettings, useSettings, type Nudges } from '@/data/settings';
import { setMotivNotif } from '@/data/notify';
import { Minus, Plus } from 'lucide-react-native';

type Key = 'appHopping' | 'videoSkipping' | 'shortsReels' | 'webtoon';
const items = (n: Nudges): { id: Key; title: string; sub: string; lab?: boolean }[] => [
  { id: 'appHopping', title: '앱을 너무 빠르게 옮길 때', sub: `1분에 ${NUDGE_LEVELS.hops[n.level]}번 넘게 바꾸면` },
  { id: 'videoSkipping', title: '유튜브 영상을 계속 넘길 때', sub: `10분에 ${NUDGE_LEVELS.videos[n.level]}개 넘게`, lab: true },
  { id: 'shortsReels', title: '쇼츠·릴스를 볼 때', sub: `${NUDGE_LEVELS.shortsMin[n.level]}분 넘게 이어 보면`, lab: true },
  { id: 'webtoon', title: '웹툰을 이어 볼 때', sub: `${n.webtoonEps}화 연속(${n.webtoonGapMin}분 안에 다음 화) · 네이버·카카오웹툰·카카오페이지`, lab: true },
];

function Pills<T extends number>({ values, value, fmt, onChange }: { values: readonly T[]; value: T; fmt: (v: T) => string; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: color.surfaceMuted, borderRadius: radius.pill, padding: 4 }}>
      {values.map((v) => (
        <View key={v} style={{ flex: 1 }}>
          <Press label={fmt(v)} onPress={() => onChange(v)} style={{ height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: value === v ? color.surface : 'transparent' }}>
            <Text v="label" c={value === v ? color.ink : color.inkSub}>{fmt(v)}</Text>
          </Press>
        </View>
      ))}
    </View>
  );
}

export default function NudgeSettings() {
  const { nudges: n, motivNotif: mn } = useSettings();
  const set = (patch: Partial<Nudges>) => updateSettings({ nudges: { ...n, ...patch } });
  const ITEMS = items(n);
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
        {ITEMS.map((i, k) => (
          <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderBottomWidth: k < ITEMS.length - 1 ? 1 : 0, borderBottomColor: color.line }}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
                <Text v="bodyStrong">{i.title}</Text>
                {i.lab ? <Chip text="실험" tone="warn" /> : null}
              </View>
              <Text v="label" c={color.inkSub}>{i.sub}</Text>
            </View>
            <Switch value={n[i.id]} onValueChange={(v) => set({ [i.id]: v })} trackColor={{ true: color.accent, false: color.line }} thumbColor="#fff" {...({ activeThumbColor: '#fff' } as object)} />
          </View>
        ))}
      </Card>
      <View style={{ gap: space.s }}>
        <Text v="label" c={color.inkSub}>얼마나 자주</Text>
        <Pills values={[0, 1, 2] as const} value={n.level} fmt={(v) => ['느슨하게', '보통', '엄격하게'][v]} onChange={(level) => set({ level })} />
      </View>
      {n.webtoon ? (
        <View style={{ gap: space.s }}>
          <Text v="label" c={color.inkSub}>웹툰: 몇 화 연속이면</Text>
          <Pills values={[2, 3, 4, 5, 6]} value={n.webtoonEps} fmt={(v) => `${v}화`} onChange={(webtoonEps) => set({ webtoonEps })} />
          <Text v="label" c={color.inkSub}>웹툰: 다음 화까지 몇 분 안이면 연속</Text>
          <Pills values={[5, 10, 20]} value={n.webtoonGapMin} fmt={(v) => `${v}분`} onChange={(webtoonGapMin) => set({ webtoonGapMin })} />
        </View>
      ) : null}
      <Card tone="muted" style={{ gap: 4 }}>
        <Text v="label" c={color.inkSub}>{"'실험' 항목은 그 앱 화면에서 쇼츠·회차 화면인지만 확인해요. 본 내용은 저장하지도, 보내지도 않아요."}</Text>
      </Card>
      <View style={{ gap: space.s }}>
        <Text v="heading">하루 한마디 알림</Text>
        <Card style={{ gap: space.l }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text v="bodyStrong">알림으로 받기</Text>
              <Text v="label" c={color.inkSub}>켤 때 알림 권한을 한 번 물어봐요</Text>
            </View>
            <Switch accessibilityLabel="하루 한마디 알림" value={mn.on} onValueChange={(on) => { setMotivNotif({ on }); }} trackColor={{ true: color.accent, false: color.line }} thumbColor="#fff" />
          </View>
          {mn.on ? (
            <>
              <Pills values={[1, 2, 3]} value={mn.count} fmt={(v) => `하루 ${v}번`} onChange={(count) => setMotivNotif({ count })} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
                <Text v="label" c={color.inkSub} style={{ flex: 1 }}>아침 알림</Text>
                <Press label="30분 앞으로" onPress={() => setMotivNotif({ atMin: (mn.atMin + 1410) % 1440 })}><Minus size={20} color={color.ink} /></Press>
                <Text v="bodyStrong" num>{fmtTime(mn.atMin)}</Text>
                <Press label="30분 뒤로" onPress={() => setMotivNotif({ atMin: (mn.atMin + 30) % 1440 })}><Plus size={20} color={color.ink} /></Press>
              </View>
              {mn.count > 1 ? <Text v="caption" c={color.inkFaint}>{mn.count === 2 ? '오후 4시에 한 번 더' : '오후 4시, 밤(잠 지키기면 잠 준비 시작 때)에 한 번씩 더'}</Text> : null}
            </>
          ) : null}
        </Card>
      </View>
      <Press onPress={() => router.push('/safari-guide')} label="iPhone 사파리 확장 안내">
        <Text v="label" c={color.accentInk}>iPhone을 쓰나요? 사파리 확장 켜는 법 →</Text>
      </Press>
      <Press onPress={() => router.push('/about')} label="앱 정보">
        <Text v="label" c={color.inkSub}>앱 정보 · 의료기기 아님 안내 →</Text>
      </Press>
    </Screen>
  );
}
