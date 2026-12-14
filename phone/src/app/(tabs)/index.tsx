import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useMemo, useState } from 'react';
import { canLogWake } from '@/domain/habits';
import { homeLine, lineOf } from '@/domain/motivation';
import { readNights } from '@/data/sleep';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListChecks, Moon, Pencil, Play, Settings, Sunrise } from 'lucide-react-native';
import { Bar, Button, Card, Chip, IconButton, IconBadge, NoteCard, Press, Text } from '@/ui/kit';
import { Signpost } from '@/ui/props';
import { Clothesline, sceneAt, Yard } from '@/ui/Yard';
import { color, pastel, radius, space, type } from '@/ui/tokens';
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
    <Card tint="butter" style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text v="caption" c={pastel.butter.ink} style={{ fontWeight: '700' }}>오늘의 미션</Text>
        {done ? <Animated.View entering={ZoomIn.springify().damping(12)}><Chip tone="good" text="완료!" /></Animated.View> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text v="bodyStrong" num>집중 {formatMinutes(focus)}<Text v="label" c={color.inkFaint}>{`  /  폰 ${formatMinutes(used)}`}</Text></Text>
        {done ? null : <Text v="caption" c={color.inkSub}>{formatMinutes(used - focus)} 더</Text>}
      </View>
      <Bar ratio={used ? focus / used : 1} fill={pastel.butter.strong} track={color.surface} h={8} />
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
    <Card tint="butter" style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <IconBadge bg={color.surface}><Sunrise size={20} color={color.warn} strokeWidth={2.2} /></IconBadge>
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
  const [seenTask, setSeenTask] = useState(settings.task);
  if (seenTask !== settings.task) { setSeenTask(settings.task); setTask(settings.task); } // 할 일 목록에서 고르면 따라온다
  const openTasks = settings.tasks.filter((t) => !t.doneAt).length;
  const recovered = state !== 'praise' && state !== mascotWithFocus(used, limitMin, 0);
  const line = recovered ? '집중 덕분에 조금 또렷해졌어.' : LINES[state];
  const insets = useSafeAreaInsets();
  const mood = state === 'clear' && missionDone(focus, used) ? 'praise' : state;
  const scene = sceneAt();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* 마당: 머리줄 → 빨랫줄 쪽지 → 토끼. 켤 때 튀어나오지 않고 짧게 나타난다(주인님 12/15). 아래 시트가 땅 끝을 살짝 덮는다. */}
        <Yard scene={scene}>
          <View style={{ paddingTop: insets.top + space.s, paddingHorizontal: space.gutter }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text v="label" c={color.inkStrong} style={{ fontWeight: '700' }}>{new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</Text>
              <IconButton label="설정" bg={color.surface} onPress={() => router.push('/nudge-settings')}><Settings size={22} color={color.ink} strokeWidth={2} /></IconButton>
            </View>
            <View style={{ marginTop: space.xl }}>
              <View style={{ position: 'absolute', top: -22, left: -space.gutter, right: -space.gutter }}><Clothesline /></View>
              <Animated.View entering={FadeIn.duration(150)}>
                <NoteCard line={homeLine()} />
              </Animated.View>
            </View>
          </View>
          <Animated.View entering={FadeIn.duration(150)} style={{ alignItems: 'center', marginTop: 0, paddingBottom: 30 }}>
            <Mascot mood={mood} size={260} />
          </Animated.View>
        </Yard>

        <View style={{ marginTop: -radius.xl, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, backgroundColor: color.bg, paddingHorizontal: space.gutter, paddingTop: 0, gap: space.section }}>
          {/* 주인공: 집중 시작(주인님 12/15 '집중 모드가 메인'). 마당 바로 아래 첫 요소 */}
          <View style={{ gap: space.m, marginTop: -space.xxl }}>{/* 마당 경계에 걸쳐 토끼 발밑으로 시선이 이어지게(Fable) */}
            <Button
              kind="hero"
              title={settings.focus ? '집중으로 돌아가기' : settings.rest ? '휴식으로 돌아가기' : `집중 시작 · ${settings.focusLen}분`}
              icon={<Play size={20} color={color.onAccent} fill={color.onAccent} />}
              onPress={() => { updateSettings({ task: task.trim() || nowTask }); router.push(settings.focus || settings.rest ? '/focus' : '/focus-start'); }}
            />
            <Text v="label" c={color.inkSub} center>{line}</Text>
          </View>

          <View style={{ gap: space.m }}>
            <Signpost
              text="지금 할 일"
              right={(
                <Press label="할 일 목록" onPress={() => router.push('/tasks')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 44, paddingLeft: space.s }}>
                  <ListChecks size={18} color={color.inkSub} strokeWidth={2} />
                  <Text v="caption" c={color.inkSub} style={{ fontWeight: '700' }}>{`목록${openTasks ? ` ${openTasks}` : ''}`}</Text>
                </Press>
              )}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 56, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: color.paper, borderWidth: 1.5, borderColor: color.noteLine }}>
              <Pencil size={18} color={pastel.lilac.strong} strokeWidth={2} />
              <TextInput value={task} onChangeText={setTask} onEndEditing={() => updateSettings({ task: task.trim() || nowTask })} placeholder="지금 할 일 하나만 적어요." placeholderTextColor={color.inkSub} accessibilityLabel="지금 할 일" style={{ flex: 1, ...type.body, color: color.ink }} />
            </View>
          </View>

          {/* 오늘 요약: 숫자 칸 대신 문장(숫자만 굵게) */}
          <View style={{ gap: space.xs }}>
            <Text v="sentence" c={color.ink}>오늘 <Text v="sentence" c={pastel.blush.ink} style={{ fontWeight: '900' }}>{formatMinutes(focus)}</Text> 집중했어요.</Text>
            <Text v="sentence" c={color.ink}>폰은 {about}<Text v="sentence" c={pastel.sky.ink} style={{ fontWeight: '900' }}>{formatMinutes(left)}</Text> 더 쓸 수 있어요.</Text>
            <Text v="caption" c={color.inkSub}>하루 한계 {formatMinutes(limitMin)}{approx ? ' · iPhone은 15~30분 단위로 어림해요' : ''}</Text>
          </View>

          <WakeCard />
          <AccessibilityCard />
          {needsAccess ? (
            iosScreenTime ? (
              <Press onPress={() => router.push('/ios-setup')} label="스크린 타임 연결">
                <Card tone="accent" style={{ gap: space.xs }}>
                  <Text v="bodyStrong">사용 시간을 재려면 스크린 타임 연결이 필요해요</Text>
                  <Text v="label" c={color.inkSub}>{"허용하고 '측정할 앱: 모든 앱'을 골라 주세요. 기록은 이 폰 안에만 있어요."}</Text>
                </Card>
              </Press>
            ) : (
              <Press onPress={openUsageAccessSettings} label="사용 정보 접근 허용">
                <Card tone="accent" style={{ gap: space.xs }}>
                  <Text v="bodyStrong">사용 시간을 재려면 허용이 필요해요</Text>
                  <Text v="label" c={color.inkSub}>설정 → 사용 정보 접근 → Fokko 켜기. 어떤 앱을 몇 분 썼는지만 보고, 기기 밖으로 보내지 않아요.</Text>
                </Card>
              </Press>
            )
          ) : null}

          <MissionStrip focus={focus} used={used} />

          {next ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
              <Moon size={18} color={pastel.lilac.strong} strokeWidth={2} />
              <Text v="label" c={color.inkSub} style={{ flex: 1 }}>{fmtTime(next.startMin)}부터 {next.name} 잠금 · 공부 앱은 열려요</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
