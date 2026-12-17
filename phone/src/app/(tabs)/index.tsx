import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useMemo, useState } from 'react';
import { canLogWake } from '@/domain/habits';
import { homeLine, lineOf } from '@/domain/motivation';
import { readNights } from '@/data/sleep';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListChecks, Moon, Pencil, Play, Settings, Sunrise } from 'lucide-react-native';
import { BigMinutes, Button, Card, IconButton, IconBadge, NoteCard, Press, RunLine, Text } from '@/ui/kit';
import { color, radius, space, type } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { countedMinutes, formatMinutes, mascotWithFocus, missionDone, remainingMinutes } from '@/domain/rules';
import { focusMinutesToday, nowTask } from '@/data/fake';
import { fmtTime, focusMinutesTodayOf, logWake, updateSettings, useSettings } from '@/data/settings';
import { openUsageAccessSettings, useToday } from '@/data/usage';
import { iosScreenTime } from '@/data/screentime';
import { AccessibilityCard } from '@/ui/AccessibilityCard';
import { ChallengeHomeCard } from '@/ui/ChallengeHomeCard';

const LINES = { clear: '탱탱! 오늘 좋다', wobbly: '살짝 어질해. 천천히 써도 돼', dizzy: '눈이 뱅글뱅글… 집중하면 또렷해져', reeling: '휘청휘청… 오늘은 여기까지 하자', focus: '다시 또렷해지는 중이야.', praise: '오늘은 집중이 더 길어. 잘했어!' } as const;

/** 잠 지키기: 아침에 '일어났어요' 한 번(주간 규칙성 기록) + 어젯밤 취침 뒤 폰 사용 */
function WakeCard() {
  const { sleep, wakeLog } = useSettings();
  const lastNight = useMemo(() => (sleep.on ? readNights(sleep, 1)?.[0] : undefined), [sleep]); // 잠 지키기를 켠 직후에도 보이게
  if (!sleep.on || !canLogWake(wakeLog, sleep.wakeMin)) return null;
  return (
    <Card style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <IconBadge bg={color.bg}><Sunrise size={20} color={color.accent} strokeWidth={1.6} /></IconBadge>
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
  const done = missionDone(focus, used);
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      {/* v6 A2 남색: 큰 숫자 + 토끼(오른쪽) → 오늘 미션 진행 선(밤 달리기 선) → 한마디 → 할 일 → 집중 시작. 켤 때 튀어나오지 않고 짧게 나타난다. */}
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.s, paddingBottom: 140, paddingHorizontal: space.gutter + 6, gap: space.section }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text v="label" c={color.inkSub}>{new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</Text>
          <IconButton label="설정" onPress={() => router.push('/nudge-settings')}><Settings size={22} color={color.inkSub} strokeWidth={1.5} /></IconButton>
        </View>

        <View>
          {/* 색 2안: 숫자·토끼 칸만 옅은 세이지 면 */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', backgroundColor: color.wash, borderRadius: radius.l, marginHorizontal: -space.m, paddingLeft: space.l, paddingTop: space.l, overflow: 'hidden', marginBottom: space.l }}>
            <View style={{ paddingBottom: space.xl, gap: space.s, flexShrink: 1 }}>
              <Text v="caption" c={color.inkSub}>오늘 집중</Text>
              <BigMinutes min={focus} />
              <Text v="caption" c={color.inkSub}>{`폰은 ${about}${formatMinutes(left)} 더 쓸 수 있어요`}</Text>
            </View>
            <Animated.View entering={FadeIn.duration(150)}>
              <Mascot mood={mood} size={176} />
            </Animated.View>
          </View>
          {/* 오늘의 미션: 폰 쓴 만큼 집중하면 완료. 밤 달리기 선(집중 화면과 같은 선) */}
          <View accessible accessibilityLabel={`오늘의 미션. 집중 ${formatMinutes(focus)}, 폰 ${formatMinutes(used)}`}>
            <RunLine ratio={used ? focus / used : 1} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s }}>
              <Text v="caption" c={color.inkSub}>{done ? lineOf('mission') : line}</Text>
              <Text v="caption" c={done ? color.accent : color.inkSub}>{done ? '미션 완료' : <>미션 · 폰 <Text v="caption" c={color.accent} style={{ fontWeight: '600' }}>{formatMinutes(used)}</Text>만큼</>}</Text>
            </View>
          </View>
        </View>

        <Animated.View entering={FadeIn.duration(150)}>
          <NoteCard line={homeLine()} />
        </Animated.View>

        <View style={{ gap: space.m }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 60, paddingLeft: space.l, paddingRight: space.xs, borderRadius: radius.s, backgroundColor: color.surface }}>
            <Pencil size={17} color={color.inkSub} strokeWidth={1.5} />
            <TextInput value={task} onChangeText={setTask} onEndEditing={() => updateSettings({ task: task.trim() || nowTask })} placeholder="지금 할 일 하나만 적어요." placeholderTextColor={color.inkSub} accessibilityLabel="지금 할 일" style={{ flex: 1, ...type.bodyStrong, color: color.ink }} />
            <Press label="할 일 목록" onPress={() => router.push('/tasks')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 44, paddingHorizontal: space.m }}>
              <ListChecks size={18} color={color.inkSub} strokeWidth={1.5} />
              <Text v="caption" c={color.inkSub}>{`목록${openTasks ? ` ${openTasks}` : ''}`}</Text>
            </Press>
          </View>
          <Button
            kind="hero"
            title={settings.focus ? '집중으로 돌아가기' : settings.rest ? '휴식으로 돌아가기' : `집중 시작 · ${settings.focusLen}분`}
            icon={<Play size={16} color={color.onAccent} fill={color.onAccent} />}
            onPress={() => { updateSettings({ task: task.trim() || nowTask }); router.push(settings.focus || settings.rest ? '/focus' : '/focus-start'); }}
          />
          {approx ? <Text v="caption" c={color.inkSub} center>iPhone은 사용 시간을 15~30분 단위로 어림해요</Text> : null}
        </View>

          <ChallengeHomeCard />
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

          {next ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
              <Moon size={18} color={color.accent} strokeWidth={1.5} />
              <Text v="label" c={color.inkSub} style={{ flex: 1 }}>{fmtTime(next.startMin)}부터 {next.name} 잠금 · 공부 앱은 열려요</Text>
            </View>
          ) : null}
      </ScrollView>
    </View>
  );
}
