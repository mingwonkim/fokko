import { router } from 'expo-router';
import { Switch, View } from 'react-native';
import { BookOpen, ChevronRight, Hourglass, Moon, Plus, Timer } from 'lucide-react-native';
import { Card, Chip, Press, Row, Screen, Section, Text } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { formatMinutes } from '@/domain/rules';
import { iosScreenTime } from '@/data/screentime';
import { fmtTime, SLEEP_ID, updateSettings, updateSleep, useSettings } from '@/data/settings';
import { AccessibilityCard } from '@/ui/AccessibilityCard';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

function DayStrip({ start, end }: { start: number; end: number }) {
  // 하루 24칸 막대에 잠금 구간 표시(자정 넘김 포함)
  const s = start / 60, e = end / 60;
  const segs = s < e ? [[s, e]] : [[s, 24], [0, e]];
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: color.surfaceMuted, overflow: 'hidden' }}>
      {segs.map(([a, b], i) => <View key={i} style={{ position: 'absolute', left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%`, top: 0, bottom: 0, backgroundColor: color.accent }} />)}
    </View>
  );
}

export default function LockTab() {
  const { limitMin, schedules, study, studyNames, locked, lockedNames, sleep, iosPicked } = useSettings();
  const lockedLabels = [...new Set(locked.map((p) => lockedNames[p] ?? p))];
  const iosLocked = iosPicked.locked ?? 0; // iOS 는 고른 개수만 안다(앱 이름은 시스템만)
  const iosStudy = iosPicked.study ?? 0;
  return (
    <Screen>
      <Text v="title">잠금</Text>

      <AccessibilityCard />

      <Press onPress={() => router.push('/limit')} label="하루 한계 바꾸기">
        <Card style={{ gap: space.s }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
            <Hourglass size={18} color={color.inkSub} />
            <Text v="label" c={color.inkSub} style={{ flex: 1 }}>하루 한계</Text>
            <ChevronRight size={18} color={color.inkFaint} />
          </View>
          <Text v="title" num>{formatMinutes(limitMin)}</Text>
          <Text v="label" c={color.inkSub}>넘으면 자정까지 잠긴 앱이 안 열려요</Text>
        </Card>
      </Press>

      <Press onPress={() => router.push('/sleep')} label="잠 지키기">
        <Card tone={sleep.on ? 'surface' : 'muted'} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <Moon size={20} color={sleep.on ? color.accent : color.inkSub} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text v="bodyStrong">잠 지키기{sleep.on ? '' : ' · 꺼짐'}</Text>
            <Text v="label" num c={color.inkSub}>{sleep.on ? `${fmtTime(sleep.bedMin)} 취침 · ${fmtTime(sleep.wakeMin)} 기상 · 1시간 전부터 잠금` : '자기 전 한 시간, 폰 내려놓기'}</Text>
          </View>
          <ChevronRight size={18} color={color.inkFaint} />
        </Card>
      </Press>

      <Section title="잠금 시간" action={<Press onPress={() => router.push('/schedule')} label="잠금 시간 추가"><Plus size={22} color={color.ink} /></Press>}>
        {schedules.map((s) => (
          <Press key={s.id} onPress={() => (s.id === SLEEP_ID && sleep.on ? router.push('/sleep') : router.push({ pathname: '/schedule', params: { id: s.id } }))} label={s.name}>
            <Card style={{ gap: space.m }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text v="bodyStrong" c={s.on ? color.ink : color.inkFaint}>{s.name}{s.on ? '' : ' · 꺼짐'}</Text>
                  <Text v="label" num c={color.inkSub}>{fmtTime(s.startMin)} → {fmtTime(s.endMin)}</Text>
                </View>
                <Switch accessibilityLabel={`${s.name} 켜기`} value={s.on} onValueChange={(on) => (s.id === SLEEP_ID && sleep.on ? updateSleep({ on }) : updateSettings({ schedules: schedules.map((x) => (x.id === s.id ? { ...x, on } : x)) }))} trackColor={{ true: color.accent, false: color.line }} thumbColor="#fff" />
              </View>
              <View style={{ gap: space.m, opacity: s.on ? 1 : 0.4 }}>
                <DayStrip start={s.startMin} end={s.endMin} />
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {DAYS.map((d, i) => (
                    <View key={d} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: s.days.includes(i) ? color.ink : color.surfaceMuted }}>
                      <Text v="caption" c={s.days.includes(i) ? color.onDark : color.inkFaint}>{d}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </Card>
          </Press>
        ))}
        <Press onPress={() => router.push('/schedule')} label="잠금 시간 추가">
          <View style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.line, borderRadius: radius.l, padding: space.xl }}>
            <Text v="label" c={color.inkFaint}>예: 시험 전날 밤 10시부터 잠그기</Text>
          </View>
        </Press>
      </Section>

      <Section title="잠글 앱">
        <Card style={{ paddingVertical: space.s }}>
          {iosScreenTime ? (
            <Row title={iosLocked ? `${iosLocked}개` : '아직 없어요'} sub={iosLocked ? '앱·카테고리 합친 개수' : '눌러서 골라요'} onPress={() => router.push({ pathname: '/ios-pick', params: { id: 'locked' } })} right={<ChevronRight size={18} color={color.inkFaint} />} last />
          ) : (
            <Row title={lockedLabels.length ? `${lockedLabels.length}개` : '아직 없어요'} sub={lockedLabels.length ? lockedLabels.slice(0, 3).join(' · ') + (lockedLabels.length > 3 ? ' 외' : '') : '눌러서 골라요'} onPress={() => router.push('/locked-apps')} right={<ChevronRight size={18} color={color.inkFaint} />} last />
          )}
        </Card>
      </Section>

      <Section title="공부 앱">
        <Press onPress={() => (iosScreenTime ? router.push({ pathname: '/ios-pick', params: { id: 'study' } }) : router.push('/study-apps'))} label="공부 앱 고르기">
          <Card style={{ gap: space.m }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              <BookOpen size={18} color={color.good} />
              <Text v="label" c={color.inkSub} style={{ flex: 1 }}>{iosScreenTime ? '잠그지 않아요' : '시간도 안 세고, 잠그지도 않아요'}</Text>
              <ChevronRight size={18} color={color.inkFaint} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {iosScreenTime ? (iosStudy ? <Chip text={`${iosStudy}개`} tone="good" /> : <Text v="label" c={color.inkFaint}>아직 없어요. 눌러서 골라요</Text>)
                : study.length ? study.map((id) => <Chip key={id} text={studyNames[id] ?? id} tone="good" />) : <Text v="label" c={color.inkFaint}>아직 없어요. 눌러서 골라요</Text>}
            </View>
          </Card>
        </Press>
      </Section>

      <Card tone="muted" style={{ flexDirection: 'row', gap: space.m, alignItems: 'center' }}>
        <Timer size={20} color={color.inkSub} />
        <Text v="label" c={color.inkSub} style={{ flex: 1 }}>집중 타이머가 도는 동안엔 잠글 앱이 모두 잠겨요</Text>
      </Card>
    </Screen>
  );
}
