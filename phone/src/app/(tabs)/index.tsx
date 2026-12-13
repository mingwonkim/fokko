import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useMemo, useState } from 'react';
import { canLogWake } from '@/domain/habits';
import { homeLine, lineOf } from '@/domain/motivation';
import { readNights } from '@/data/sleep';
import { TextInput, View } from 'react-native';
import { Moon, Pencil, Play, Settings, Sunrise } from 'lucide-react-native';
import { Bar, Button, Card, Chip, IconButton, Press, Quote, Screen, Text } from '@/ui/kit';
import { color, radius, space, stateTint, type } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { countedMinutes, formatMinutes, mascotWithFocus, missionDone, remainingMinutes } from '@/domain/rules';
import { focusMinutesToday, nowTask } from '@/data/fake';
import { fmtTime, focusMinutesTodayOf, logWake, updateSettings, useSettings } from '@/data/settings';
import { openUsageAccessSettings, useToday } from '@/data/usage';
import { iosScreenTime } from '@/data/screentime';
import { AccessibilityCard } from '@/ui/AccessibilityCard';

const LINES = { clear: '탱탱! 오늘 좋다', wobbly: '살짝 어질해. 천천히 써도 돼', dizzy: '눈이 뱅글뱅글… 집중하면 또렷해져', reeling: '휘청휘청… 오늘은 여기까지 하자', focus: '다시 또렷해지는 중이야.', praise: '오늘은 집중이 더 길어. 잘했어!' } as const;

/** 오늘의 미션: 한 줄 띠 — 집중 시간이 폰 시간을 따라잡으면 완료 */
function MissionStrip({ focus, used }: { focus: number; used: number }) {
  const done = missionDone(focus, used);
  return (
    <Card style={{ gap: space.m, paddingVertical: space.l }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text v="micro" c={color.inkFaint}>오늘의 미션</Text>
        {done ? <Animated.View entering={ZoomIn.springify().damping(12)}><Chip tone="good" text="완료!" /></Animated.View> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text v="bodyStrong" num>집중 {formatMinutes(focus)}<Text v="label" c={color.inkFaint}>{`  /  폰 ${formatMinutes(used)}`}</Text></Text>
        {done ? null : <Text v="caption" c={color.inkSub}>{formatMinutes(used - focus)} 더</Text>}
      </View>
      <Bar ratio={used ? focus / used : 1} />
      {done ? <Text v="label" c={color.inkSub}>{lineOf('mission')}</Text> : null}
    </Card>
  );
}

/** 잠 지키기: 아침에 '일어났어요' 한 번(주간 규칙성 기록) + 어젯밤 취침 뒤 폰 사용 */
function WakeCard() {
  const { sleep, wakeLog } = useSettings();
  const lastNight = useMemo(() => (sleep.on ? readNights(sleep, 1)?.[0] : undefined), [sleep]); // 잠 지키기를 켠 직후에도 보이게
  if (!sleep.on || !canLogWake(wakeLog, sleep.wakeMin)) return null;
  return (
    <Card style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <Sunrise size={22} color={color.ink} strokeWidth={1.75} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="bodyStrong">좋은 아침이에요</Text>
          <Text v="label" c={color.inkSub}>{lastNight ? (lastNight.min ? `어젯밤 ${fmtTime(sleep.bedMin)} 뒤에 폰 ${formatMinutes(lastNight.min)}` : `어젯밤 ${fmtTime(sleep.bedMin)} 뒤엔 폰을 안 썼어요`) : '일어난 시각을 한 번만 남겨요'}</Text>
        </View>
      </View>
      <Button kind="dark" title="일어났어요" onPress={() => logWake()} />
    </Card>
  );
}

export default function Today() {
  const { focus: f } = useLocalSearchParams<{ focus?: string }>();
  const { usage: today, live, needsAccess, approx } = useToday();
  const about = approx ? '약 ' : ''; // iOS 는 15~30분 단위 어림값
  const settings = useSettings();
  const { limitMin, schedules } = settings;
  const next = schedules.find((s) => s.on);
  const focus = f ? Number(f) : live || needsAccess ? focusMinutesTodayOf(settings) : focusMinutesToday;
  const used = countedMinutes(today);
  const state = mascotWithFocus(used, limitMin, focus);
  const left = remainingMinutes(today, limitMin);
  const [task, setTask] = useState(settings.task);
  const recovered = state !== 'praise' && state !== mascotWithFocus(used, limitMin, 0);
  const line = recovered ? '집중 덕분에 조금 또렷해졌어.' : LINES[state];
    const mood = state === 'clear' && missionDone(focus, used) ? 'praise' : state;
  return (
    <Screen bg={stateTint[state]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text v="label" c={color.inkSub}>{new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</Text>
        <IconButton label="설정" onPress={() => router.push('/nudge-settings')}><Settings size={24} color={color.inkSub} strokeWidth={1.75} /></IconButton>
      </View>

      <Animated.View entering={FadeInDown.springify().damping(14)} style={{ paddingTop: space.xxl, paddingBottom: space.l }}>
        <Quote line={homeLine()} />
      </Animated.View>

      <WakeCard />
      <AccessibilityCard />
      {needsAccess ? (
        iosScreenTime ? (
          <Press onPress={() => router.push('/ios-setup')} label="스크린 타임 연결">
            <Card tone="muted" style={{ gap: space.xs }}>
              <Text v="bodyStrong">사용 시간을 재려면 스크린 타임 연결이 필요해요</Text>
              <Text v="label" c={color.inkSub}>{"허용하고 '측정할 앱: 모든 앱'을 골라 주세요. 기록은 이 폰 안에만 있어요."}</Text>
            </Card>
          </Press>
        ) : (
          <Press onPress={openUsageAccessSettings} label="사용 정보 접근 허용">
            <Card tone="muted" style={{ gap: space.xs }}>
              <Text v="bodyStrong">사용 시간을 재려면 허용이 필요해요</Text>
              <Text v="label" c={color.inkSub}>설정 → 사용 정보 접근 → Fokko 켜기. 어떤 앱을 몇 분 썼는지만 보고, 기기 밖으로 보내지 않아요.</Text>
            </Card>
          </Press>
        )
      ) : null}

      <View style={{ gap: space.m }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text v="hero" num>{about}{formatMinutes(left)}<Text v="bodyStrong" c={color.inkSub}> 남음</Text></Text>
          <Text v="caption" c={color.inkFaint}>한계 {formatMinutes(limitMin)}</Text>
        </View>
        <Bar ratio={left / limitMin} />
        {approx ? <Text v="caption" c={color.inkFaint}>iPhone은 15~30분 단위로 어림해요.</Text> : null}
      </View>

      {/* 토끼 무대: 왼쪽 말 + 오른쪽 토끼가 집중 버튼 위에 올라선다(후광 없음) */}
      <View style={{ gap: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', zIndex: 1 }}>
          <Text v="bodyStrong" c={color.inkSub} style={{ flex: 1, maxWidth: 220, paddingBottom: space.xl }}>{line}</Text>
          <View style={{ flex: 1, alignItems: 'flex-end', marginBottom: -8, paddingRight: space.s }}>
            <Mascot mood={mood} size={96} />
          </View>
        </View>
        <Button
          kind="primary"
          title={settings.focus ? '집중으로 돌아가기' : `집중 시작 · ${settings.focusLen}분`}
          icon={<Play size={18} color={color.onAccent} fill={color.onAccent} />}
          onPress={() => { updateSettings({ task: task.trim() || nowTask }); router.push(settings.focus ? '/focus' : '/focus-start'); }}
        />
      </View>

      <MissionStrip focus={focus} used={used} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 52, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: color.surface }}>
        <Pencil size={18} color={color.inkSub} strokeWidth={1.75} />
        <TextInput value={task} onChangeText={setTask} onEndEditing={() => updateSettings({ task: task.trim() || nowTask })} placeholder="지금 할 일 하나만 적어요." placeholderTextColor={color.inkFaint} accessibilityLabel="지금 할 일" style={{ flex: 1, ...type.body, color: color.ink }} />
      </View>

      {next ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.s }}>
          <Moon size={18} color={color.inkSub} strokeWidth={1.75} />
          <Text v="label" c={color.inkSub} style={{ flex: 1 }}>{fmtTime(next.startMin)}부터 {next.name} 잠금 · 공부 앱은 열려요</Text>
        </View>
      ) : null}
    </Screen>
  );
}
