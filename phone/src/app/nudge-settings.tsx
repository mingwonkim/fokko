import { router } from 'expo-router';
import { View } from 'react-native';
import { Card, Press, Screen, Text, Toggle, TopBar } from '@/ui/kit';
import { color, pastel, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { fmtTime, NUDGE_LEVELS, updateSettings, useSettings, type Nudges } from '@/data/settings';
import { setMotivNotif } from '@/data/notify';
import { Minus, Plus } from 'lucide-react-native';
import { iosScreenTime } from '@/data/screentime';
import { IOS_NUDGE_EVERY, webtoonEvery } from '@/domain/iosPlan';
import { canUse, FREE_NUDGES_PER_DAY, isPlusNudge } from '@/domain/plus';
import { openPaywall } from '@/data/plus';

type Key = 'appHopping' | 'videoSkipping' | 'shortsReels' | 'webtoon';
type Item = { id: Key; title: string; sub: string; lab?: boolean; pick?: 'shorts' | 'webtoon'; guide?: boolean };
// iPhone 은 다른 앱 화면 안을 못 본다 → 고른 앱을 쓴 시간(A)·단축어 앱 열림(B)으로 어림. 영상 넘김은 사파리 확장만.
const iosItems = (n: Nudges): Item[] => [
  { id: 'appHopping', title: '앱을 이리저리 옮겨 다닐 때', sub: `단축어에 넣어 둔 앱을 1분에 ${NUDGE_LEVELS.hops[n.level]}번 넘게 열면`, lab: true, guide: true },
  { id: 'shortsReels', title: '쇼츠 앱을 오래 볼 때', sub: `고른 앱을 ${IOS_NUDGE_EVERY.shorts[n.level]}분 쓸 때마다(쇼츠만 따로 세지는 못해요)`, lab: true, pick: 'shorts' },
  { id: 'webtoon', title: '웹툰을 이어 볼 때', sub: `고른 웹툰 앱을 ${webtoonEvery(n.webtoonEps)}분(약 ${n.webtoonEps}화) 볼 때마다`, lab: true, pick: 'webtoon' },
];
const items = (n: Nudges): Item[] => iosScreenTime ? iosItems(n) : [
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
          <Press label={fmt(v)} onPress={() => onChange(v)} style={{ height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: value === v ? color.line : 'transparent' }}>
            <Text v="label" c={value === v ? color.ink : color.inkSub} style={value === v ? { fontWeight: '600' } : undefined}>{fmt(v)}</Text>
          </Press>
        </View>
      ))}
    </View>
  );
}

export default function NudgeSettings() {
  const { nudges: n, motivNotif: mn, iosPicked, plus } = useSettings();
  const set = (patch: Partial<Nudges>) => updateSettings({ nudges: { ...n, ...patch } });
  const counted = (k: Key) => isPlusNudge(k) && !canUse('contentNudge', plus); // 무료는 쇼츠·웹툰·영상 넘김 합쳐 하루 3번
  const on = (k: Key) => n[k];
  const toggle = (k: Key, v: boolean) => set({ [k]: v });
  const ITEMS = items(n);
  return (
    <Screen bottomInset={40}>
      <TopBar onBack={() => router.back()} />
      {/* 토끼가 아래 카드 윗변에 올라선다 */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.m, marginBottom: -space.xxl - 4, zIndex: 1 }}>
        <View style={{ flex: 1, gap: space.s, paddingBottom: space.xxl + 4 }}>
          <Text v="title">캐릭터가{'\n'}말려 주기</Text>
          <Text v="label" c={color.inkSub}>무심코 빠질 때 한 번 물어봐요.{'\n'}언제든 끌 수 있어요.</Text>
        </View>
        <Mascot mood="ask" size={88} />
      </View>
      <Card style={{ paddingVertical: space.xs }}>
        {ITEMS.map((i, k) => (
          <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64, paddingVertical: space.m, borderBottomWidth: k < ITEMS.length - 1 ? 1 : 0, borderBottomColor: color.hair }}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
                <Text v="bodyStrong">{i.title}</Text>
                {counted(i.id) ? <View style={{ height: 20, paddingHorizontal: 6, borderRadius: 6, backgroundColor: color.accentSoft, justifyContent: 'center' }}><Text v="micro" c={color.accentInk} style={{ letterSpacing: 0 }}>{`하루 ${FREE_NUDGES_PER_DAY}번`}</Text></View> : null}
                {i.lab ? <View style={{ height: 20, paddingHorizontal: 6, borderRadius: 6, backgroundColor: color.surfaceMuted, justifyContent: 'center' }}><Text v="micro" c={color.inkSub} style={{ letterSpacing: 0 }}>실험</Text></View> : null}
              </View>
              <Text v="caption" c={color.inkSub}>{i.sub}</Text>
              {i.pick && on(i.id) ? (
                <Press label="앱 고르기" onPress={() => router.push({ pathname: '/ios-pick', params: { id: i.pick } })}>
                  <Text v="label" c={color.ink}>{iosPicked[i.pick] ? `${iosPicked[i.pick]}개 골랐어요 · 바꾸기 →` : '앱 고르기 →'}</Text>
                </Press>
              ) : null}
              {i.guide && on(i.id) ? (
                <Press label="단축어 자동화 만드는 법" onPress={() => router.push('/shortcuts-guide')}>
                  <Text v="label" c={color.ink}>단축어 자동화 만드는 법 →</Text>
                </Press>
              ) : null}
            </View>
            <Toggle value={on(i.id)} onChange={(v) => toggle(i.id, v)} />
          </View>
        ))}
      </Card>
      {canUse('contentNudge', plus) ? null : (
        <Press label="플러스로 말려 주기 무제한" onPress={() => openPaywall('contentNudge')} style={{ backgroundColor: pastel.butter.bg, borderWidth: 1.5, borderColor: pastel.butter.edge, borderRadius: 8, padding: space.l }}>
          <Text v="label" c={pastel.butter.ink}>{iosScreenTime
            ? `무료는 하루 ${FREE_NUDGES_PER_DAY}번이에요. 쇼츠·웹툰을 둘 다 켜면 쇼츠 2번·웹툰 1번, 하나만 켜면 3번(자정에 다시 세요). 플러스는 무제한 →`
            : `쇼츠·릴스·웹툰·영상 넘김은 합쳐서 하루 ${FREE_NUDGES_PER_DAY}번까지 무료예요(자정에 다시 세요). 플러스는 무제한 →`}</Text>
        </Press>
      )}
      <View style={{ gap: space.s }}>
        <Text v="caption" c={color.inkSub}>얼마나 자주</Text>
        <Pills values={[0, 1, 2] as const} value={n.level} fmt={(v) => ['느슨하게', '보통', '엄격하게'][v]} onChange={(level) => set({ level })} />
      </View>
      {on('webtoon') ? (
        <View style={{ gap: space.s }}>
          <Text v="label" c={color.inkSub}>웹툰: 몇 화 연속이면</Text>
          <Pills values={[2, 3, 4, 5, 6]} value={n.webtoonEps} fmt={(v) => `${v}화`} onChange={(webtoonEps) => set({ webtoonEps })} />
          {iosScreenTime ? null : (
            <>
              <Text v="label" c={color.inkSub}>웹툰: 다음 화까지 몇 분 안이면 연속</Text>
              <Pills values={[5, 10, 20]} value={n.webtoonGapMin} fmt={(v) => `${v}분`} onChange={(webtoonGapMin) => set({ webtoonGapMin })} />
            </>
          )}
        </View>
      ) : null}
      <View>
        <Text v="caption" c={color.inkFaint}>{iosScreenTime ? '영상을 계속 넘기는 건 iPhone 앱 안에서는 알 수 없어요. 사파리로 보면 사파리 확장이 대신 세요.' : "'실험' 항목은 그 앱 화면에서 쇼츠·회차 화면인지만 확인해요. 본 내용은 저장하지도, 보내지도 않아요."}</Text>
      </View>
      <View style={{ gap: space.s }}>
        <Text v="caption" c={color.inkFaint}>하루 한마디 알림</Text>
        <Card style={{ gap: space.l }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text v="bodyStrong">알림으로 받기</Text>
              <Text v="label" c={color.inkSub}>켤 때 알림 권한을 한 번 물어봐요</Text>
            </View>
            <Toggle label="하루 한마디 알림" value={mn.on} onChange={(on) => { setMotivNotif({ on }); }} />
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
        <Text v="label" c={color.ink}>iPhone을 쓰나요? 사파리 확장 켜는 법 →</Text>
      </Press>
    </Screen>
  );
}
