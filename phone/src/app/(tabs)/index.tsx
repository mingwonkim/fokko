import { router, useLocalSearchParams } from 'expo-router';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useMemo, useState } from 'react';
import { canLogWake } from '@/domain/habits';
import { homeLine, lineOf } from '@/domain/motivation';
import { Quote } from 'lucide-react-native';
import { readNights } from '@/data/sleep';
import { TextInput, View } from 'react-native';
import { Moon, Pencil, Play, Settings, Sunrise } from 'lucide-react-native';
import { Bar, Button, Card, Chip, IconButton, Press, Screen, Text } from '@/ui/kit';
import { color, radius, size, space, stateTint, type } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { countedMinutes, excludedMinutes, formatMinutes, mascotWithFocus, missionDone, remainingMinutes } from '@/domain/rules';
import { focusMinutesToday, nowTask } from '@/data/fake';
import { fmtTime, focusMinutesTodayOf, logWake, updateSettings, useSettings } from '@/data/settings';
import { openUsageAccessSettings, useToday } from '@/data/usage';
import { iosScreenTime } from '@/data/screentime';
import { AccessibilityCard } from '@/ui/AccessibilityCard';

const LINES = { clear: '탱탱! 오늘 좋다', wobbly: '살짝 어질해. 천천히 써도 돼', dizzy: '눈이 뱅글뱅글… 집중하면 또렷해져', reeling: '휘청휘청… 오늘은 여기까지 하자', focus: '다시 또렷해지는 중이야.', praise: '오늘은 집중이 더 길어. 잘했어!' } as const;

function MissionBars({ focus, used, limitMin }: { focus: number; used: number; limitMin: number }) {
  const max = Math.max(limitMin, focus, used, 1);
  const done = missionDone(focus, used);
  return (
    <Card style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text v="bodyStrong">오늘의 미션</Text>
        {done ? <Animated.View entering={ZoomIn.springify().damping(12)}><Chip tone="good" text="완료!" /></Animated.View> : <Text v="label" c={color.inkSub}>{formatMinutes(used - focus)} 더 집중하면 완료</Text>}
      </View>
      <Text v="label" c={color.inkSub}>{done ? lineOf('mission') : '“조금씩 따라잡고 있어.”'}</Text>
      {[['집중', focus, color.good], ['폰', used, color.inkFaint]].map(([t, v, c]) => (
        <View key={t as string} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <Text v="label" style={{ width: 28 }}>{t as string}</Text>
          <View style={{ flex: 1 }}><Bar ratio={(v as number) / max} fill={c as string} h={8} /></View>
          <Text v="label" num lines={1} style={{ width: 84, textAlign: 'right' }}>{formatMinutes(v as number)}</Text>
        </View>
      ))}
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
        <Sunrise size={22} color={color.warn} />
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
  const line = recovered ? `집중 덕분에 조금 또렷해졌어. ${formatMinutes(left)} 남았어` : LINES[state];
  const low = left / limitMin < 0.25;
  return (
    <Screen bg={stateTint[state]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text v="label" c={color.inkSub}>{new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</Text>
        <IconButton label="설정" onPress={() => router.push('/nudge-settings')}><Settings size={20} color={color.ink} /></IconButton>
      </View>

      <View style={{ flexDirection: 'row', gap: space.m, paddingVertical: space.xs }}>
        <Quote size={18} color={color.accent} />
        <Text v="bodyStrong" style={{ flex: 1 }}>{homeLine()}</Text>
      </View>

      <WakeCard />
      <AccessibilityCard />
      {needsAccess ? (
        iosScreenTime ? (
          <Press onPress={() => router.push('/ios-setup')} label="스크린 타임 연결">
            <Card tone="dark" style={{ gap: space.xs }}>
              <Text v="bodyStrong" c={color.onDark}>사용 시간을 재려면 스크린 타임 연결이 필요해요</Text>
              <Text v="label" c={color.inkFaint}>{"허용하고 '측정할 앱: 모든 앱'을 골라 주세요. 기록은 이 폰 안에만 있어요."}</Text>
            </Card>
          </Press>
        ) : (
          <Press onPress={openUsageAccessSettings} label="사용 정보 접근 허용">
            <Card tone="dark" style={{ gap: space.xs }}>
              <Text v="bodyStrong" c={color.onDark}>사용 시간을 재려면 허용이 필요해요</Text>
              <Text v="label" c={color.inkFaint}>설정 → 사용 정보 접근 → Fokko 켜기. 어떤 앱을 몇 분 썼는지만 보고, 기기 밖으로 보내지 않아요.</Text>
            </Card>
          </Press>
        )
      ) : null}

      <Card>
        <Text v="label" c={color.inkSub}>오늘 남은 시간</Text>
        <Text v="hero" num>{about}{formatMinutes(left)}</Text>
        <View style={{ height: space.m }} />
        <Bar ratio={left / limitMin} fill={low ? color.warn : color.accent} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.s }}>
          <Text v="caption" c={color.inkSub}>{about}{formatMinutes(used)} 씀</Text>
          <Text v="caption" c={color.inkSub}>한계 {formatMinutes(limitMin)}</Text>
        </View>
        <View style={{ marginTop: space.m }}>
          {approx ? <Text v="caption" c={color.inkFaint}>iPhone은 15~30분 단위로 어림해요. 공부 앱 시간도 함께 세요.</Text> : <Chip tone="good" text={`집중·공부 앱 ${formatMinutes(excludedMinutes(today) - today.callMin)}은 계산에서 빠졌어요`} />}
        </View>
      </Card>

      <View style={{ alignItems: 'center', gap: space.s, paddingVertical: space.s }}>
        <View style={{ backgroundColor: color.surface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16 }}>
          <Text v="label">{line}</Text>
        </View>
        <Mascot mood={state === 'clear' && missionDone(focus, used) ? 'praise' : state} size={132} />
      </View>

      <MissionBars focus={focus} used={used} limitMin={limitMin} />

      <Press onPress={() => { updateSettings({ task: task.trim() || nowTask }); router.push(settings.focus ? '/focus' : '/focus-start'); }} label="집중 시작">
        <Card tone="dark" style={{ flexDirection: 'row', alignItems: 'center', gap: space.l }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Play size={22} color="#fff" fill="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text v="caption" c={color.inkFaint}>지금 할 일</Text>
            <Text v="bodyStrong" c={color.onDark} lines={1}>{task || nowTask}</Text>
          </View>
          <Text v="label" c={color.onDark}>{settings.focus ? '진행 중' : `${settings.focusLen}분`}</Text>
        </Card>
      </Press>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: size.row, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: color.surface }}>
        <Pencil size={18} color={color.inkSub} />
        <TextInput value={task} onChangeText={setTask} onEndEditing={() => updateSettings({ task: task.trim() || nowTask })} placeholder="지금 할 일 하나만 적어요." placeholderTextColor={color.inkFaint} accessibilityLabel="지금 할 일" style={{ flex: 1, ...type.body, color: color.ink }} />
      </View>

      {next ? (
        <Card tone="muted" style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <Moon size={20} color={color.inkSub} />
          <Text v="label" c={color.inkSub} style={{ flex: 1 }}>{fmtTime(next.startMin)}부터 {next.name} 잠금 · 공부 앱은 열려요</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
