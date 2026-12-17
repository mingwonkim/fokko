import { router } from 'expo-router';
import { View } from 'react-native';
import { BookOpen, ChevronRight, Hourglass, Moon, Plus } from 'lucide-react-native';
import { BigMinutes, Card, Chip, Press, Row, Screen, Section, Text, Toggle } from '@/ui/kit';
import { Mascot } from '@/mascot/Mascot';
import { color, pastel, radius, space } from '@/ui/tokens';
import { iosScreenTime } from '@/data/screentime';
import { fmtTime, SLEEP_ID, updateSettings, updateSleep, useSettings } from '@/data/settings';
import { AccessibilityCard } from '@/ui/AccessibilityCard';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

function DayStrip({ start, end }: { start: number; end: number }) {
  // 하루 24칸 막대에 잠금 구간 표시(자정 넘김 포함)
  const s = start / 60, e = end / 60;
  const segs = s < e ? [[s, e]] : [[s, 24], [0, e]];
  return (
    <View style={{ height: 3, borderRadius: 2, backgroundColor: color.line, overflow: 'hidden' }}>
      {segs.map(([a, b], i) => <View key={i} style={{ position: 'absolute', left: `${(a / 24) * 100}%`, width: `${((b - a) / 24) * 100}%`, top: 0, bottom: 0, backgroundColor: pastel.lilac.strong }} />)}
    </View>
  );
}

export default function LockTab() {
  const { limitMin, schedules, study, studyNames, locked, lockedNames, sleep, iosPicked, focusLockAll, focusAllow, focusAllowNames } = useSettings();
  const allowCount = iosScreenTime ? (iosPicked.focusAllow ?? 0) : focusAllow.length;
  const allowSub = !iosScreenTime && focusAllow.length ? focusAllow.slice(0, 3).map((p) => focusAllowNames[p] ?? p).join(' · ') + (focusAllow.length > 3 ? ' 외' : '') : '공부 앱·전화 같은 기본 앱은 원래 열려요';
  const lockedLabels = [...new Set(locked.map((p) => lockedNames[p] ?? p))];
  const iosLocked = iosPicked.locked ?? 0; // iOS 는 고른 개수만 안다(앱 이름은 시스템만)
  const iosStudy = iosPicked.study ?? 0;
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: space.l }}>
        <Text v="title">잠금</Text>
        <View style={{ marginRight: -space.s, marginBottom: -space.l }}><Mascot mood="clear" size={84} breathe={false} /></View>
      </View>

      <AccessibilityCard />

      <Card tint="sky" style={{ paddingVertical: space.xs }}>
        <Press onPress={() => router.push('/limit')} label="하루 한계 바꾸기">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 72, borderBottomWidth: 1, borderBottomColor: color.line }}>
            <Hourglass size={20} color={pastel.sky.ink} strokeWidth={1.75} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text v="caption" c={color.inkSub}>하루 한계</Text>
              <BigMinutes min={limitMin} size={40} />
            </View>
            <ChevronRight size={18} color={color.iconDim} />
          </View>
        </Press>
        <Press onPress={() => router.push('/sleep')} label="잠 지키기">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64 }}>
            <Moon size={20} color={pastel.lilac.ink} strokeWidth={1.75} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text v="bodyStrong">잠 지키기{sleep.on ? '' : ' · 꺼짐'}</Text>
              <Text v="caption" num c={color.inkSub}>{sleep.on ? `${fmtTime(sleep.bedMin)} 취침 · ${fmtTime(sleep.wakeMin)} 기상 · 1시간 전부터 잠금` : '자기 전 한 시간, 폰 내려놓기'}</Text>
            </View>
            <ChevronRight size={18} color={color.iconDim} />
          </View>
        </Press>
      </Card>
      <Text v="caption" c={color.inkFaint} style={{ marginTop: -space.m }}>한계를 넘으면 자정까지 잠긴 앱이 안 열려요.</Text>

      <Section title="집중하는 동안">
        <Card tint="butter" style={{ paddingVertical: space.s }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 64, borderBottomWidth: focusLockAll ? 1.5 : 0, borderBottomColor: pastel.butter.edge }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text v="bodyStrong">대부분의 앱 잠그기</Text>
              <Text v="caption" c={color.inkSub}>{focusLockAll ? '집중이 끝나거나 그만두면 바로 풀려요' : '꺼 두면 잠글 앱만 잠겨요'}</Text>
            </View>
            <Toggle label="집중하는 동안 대부분의 앱 잠그기" value={focusLockAll} onChange={(on) => updateSettings({ focusLockAll: on })} />
          </View>
          {focusLockAll ? (
            <Row title={allowCount ? `열어 둘 앱 ${allowCount}개` : '열어 둘 앱 고르기'} sub={allowSub} onPress={() => router.push('/focus-allow')} right={<ChevronRight size={18} color={color.inkFaint} />} last />
          ) : null}
        </Card>
      </Section>

      <Section title="잠금 시간">
        {schedules.map((s) => (
          <Press key={s.id} onPress={() => (s.id === SLEEP_ID && sleep.on ? router.push('/sleep') : router.push({ pathname: '/schedule', params: { id: s.id } }))} label={s.name}>
            <Card tint={s.on ? 'lilac' : undefined} style={{ gap: space.m }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text v="bodyStrong" c={s.on ? color.ink : color.inkFaint}>{s.name}{s.on ? '' : ' · 꺼짐'}</Text>
                  <Text v="label" num c={color.inkSub}>{fmtTime(s.startMin)} → {fmtTime(s.endMin)}</Text>
                </View>
                <Toggle label={`${s.name} 켜기`} value={s.on} onChange={(on) => (s.id === SLEEP_ID && sleep.on ? updateSleep({ on }) : updateSettings({ schedules: schedules.map((x) => (x.id === s.id ? { ...x, on } : x)) }))} />
              </View>
              <View style={{ gap: space.m, opacity: s.on ? 1 : 0.7 }}>
                <DayStrip start={s.startMin} end={s.endMin} />
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {DAYS.map((d, i) => (
                    <View key={d} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: s.days.includes(i) ? pastel.lilac.mid : 'transparent' }}>
                      <Text v="caption" c={s.days.includes(i) ? color.ink : color.inkFaint} style={s.days.includes(i) ? { fontWeight: '700' } : undefined}>{d}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </Card>
          </Press>
        ))}
        <Press onPress={() => router.push('/schedule')} label="잠금 시간 추가">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, height: 52, paddingHorizontal: space.xl, borderRadius: radius.m, backgroundColor: color.surface }}>
            <Plus size={18} color={color.ink} strokeWidth={2} />
            <Text v="bodyStrong" style={{ fontSize: 15 }}>잠금 시간 추가</Text>
          </View>
        </Press>
      </Section>

      <Section title="잠글 앱">
        <Card tint="lilac" style={{ paddingVertical: space.s }}>
          {iosScreenTime ? (
            <Row title={iosLocked ? `${iosLocked}개` : '아직 없어요'} sub={iosLocked ? '앱·카테고리 합친 개수' : '눌러서 골라요'} onPress={() => router.push({ pathname: '/ios-pick', params: { id: 'locked' } })} right={<ChevronRight size={18} color={color.inkFaint} />} last />
          ) : (
            <Row title={lockedLabels.length ? `${lockedLabels.length}개` : '아직 없어요'} sub={lockedLabels.length ? lockedLabels.slice(0, 3).join(' · ') + (lockedLabels.length > 3 ? ' 외' : '') : '눌러서 골라요'} onPress={() => router.push('/locked-apps')} right={<ChevronRight size={18} color={color.inkFaint} />} last />
          )}
        </Card>
      </Section>

      <Section title="공부 앱">
        <Press onPress={() => (iosScreenTime ? router.push({ pathname: '/ios-pick', params: { id: 'study' } }) : router.push('/study-apps'))} label="공부 앱 고르기">
          <Card tint="mint" style={{ gap: space.m }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              <BookOpen size={18} color={pastel.mint.ink} strokeWidth={1.75} />
              <Text v="label" c={color.inkSub} style={{ flex: 1 }}>{iosScreenTime ? '잠그지 않아요' : '시간도 안 세고, 잠그지도 않아요'}</Text>
              <ChevronRight size={18} color={color.inkFaint} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {iosScreenTime ? (iosStudy ? <Chip text={`${iosStudy}개`} tone="good" bg={color.surface} /> : <Text v="label" c={color.inkFaint}>아직 없어요. 눌러서 골라요</Text>)
                : study.length ? study.map((id) => <Chip key={id} text={studyNames[id] ?? id} tone="good" bg={color.surface} />) : <Text v="label" c={color.inkFaint}>아직 없어요. 눌러서 골라요</Text>}
            </View>
          </Card>
        </Press>
      </Section>

    </Screen>
  );
}
