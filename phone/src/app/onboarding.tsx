import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AppState, PermissionsAndroid, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, CheckCircle2, ChevronLeft, EyeOff, ScanEye, ShieldCheck, Smartphone } from 'lucide-react-native';
import { Bar, Button, Card, Chip, IconButton, Press, Text } from '@/ui/kit';
import { color, radius, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { formatMinutes, LIMIT_LADDER, recommendLimit } from '@/domain/rules';
import { accessibilityState, getSettings, openAccessibilitySettings, updateSettings } from '@/data/settings';
import { openUsageAccessSettings } from '@/data/usage';
import { FokkoUsage } from '../../modules/fokko-usage';
import { allApps, lockedApps } from '@/data/fake';
import { AppPicker, namesOf, useInstalledApps } from '@/ui/AppPicker';

const STEPS = 9;
const NOTIF = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
const needsNotifAsk = Platform.OS === 'android' && Number(Platform.Version) >= 33;

/** 권한 상태(설정 화면에서 돌아올 때마다 다시 확인). 네이티브가 없으면(웹·iOS 시안) 항상 허용으로 본다. */
function usePermissions() {
  const read = () => ({ usage: FokkoUsage ? FokkoUsage.hasUsageAccess() : true, a11y: accessibilityState() !== 'off' });
  const [p, setP] = useState(read);
  const [notif, setNotif] = useState<boolean | null>(needsNotifAsk ? null : true);
  useEffect(() => {
    if (needsNotifAsk) PermissionsAndroid.check(NOTIF).then(setNotif);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') setP(read()); });
    return () => sub.remove();
  }, []);
  const askNotif = async () => setNotif((await PermissionsAndroid.request(NOTIF)) === PermissionsAndroid.RESULTS.GRANTED);
  return { ...p, notif, askNotif };
}

const fakeLocked = lockedApps.map((a) => ({ id: a.id, name: a.name, glyph: a.glyph, color: a.color }));
const fakeStudy = allApps.map((a) => ({ id: a.id, name: a.name, group: a.group, glyph: a.glyph, color: a.color }));

function PermStep({ Icon, title, body, done, note }: { Icon: typeof Smartphone; title: string; body: string; done: boolean; note: string }) {
  return (
    <>
      <Icon size={40} color={color.accent} />
      <Text v="title">{title}</Text>
      <Text v="body" c={color.inkSub}>{body}</Text>
      {done ? (
        <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
          <CheckCircle2 size={20} color={color.good} />
          <Text v="bodyStrong" c={color.good}>허용됐어요</Text>
        </View>
      ) : null}
      <Text v="caption" c={color.inkFaint}>{note}</Text>
    </>
  );
}
const ANSWERS = [120, 180, 240, 300, 360, 480];

export default function Onboarding() {
  const params = useLocalSearchParams<{ step?: string }>();
  const [step, setStep] = useState(Number(params.step ?? 1));
  const [answer, setAnswer] = useState(240);
  const perm = usePermissions();
  const s0 = getSettings();
  const [locked, setLocked] = useState<string[]>(s0.locked);
  const [study, setStudy] = useState<string[]>(s0.study);
  const lockItems = useInstalledApps([], fakeLocked);
  const studyItems = useInstalledApps(locked, fakeStudy);
  // 기본 잠글 앱 중 이 폰에 깔린 것만 센다
  const lockedSel = FokkoUsage && lockItems ? locked.filter((p) => lockItems.some((a) => a.id === p)) : locked;
  const finish = (watch: boolean) => {
    const s = getSettings();
    updateSettings({ onboarded: true, ...(watch ? { nudges: { ...s.nudges, shortsReels: true, videoSkipping: true, webtoon: true } } : {}) });
    router.replace('/');
  };
  const leave: Record<number, () => void> = {
    3: () => updateSettings({ limitMin: recommendLimit(answer) }),
    // 깔린 앱만 남겨 저장(기본값 중 안 깔린 앱은 뺀다)
    7: () => updateSettings({ locked: lockedSel, lockedNames: { ...getSettings().lockedNames, ...namesOf(lockItems, lockedSel) } }),
    8: () => updateSettings({ study, studyNames: { ...getSettings().studyNames, ...namesOf(studyItems, study) } }),
  };
  const next = () => { leave[step]?.(); if (step < STEPS) setStep(step + 1); else finish(false); };
  // 권한 단계: 아직이면 설정으로 보내고, 돌아오면 확인. 거부해도 '나중에'로 계속 간다.
  const permStep = { 4: { done: perm.usage, go: openUsageAccessSettings }, 5: { done: perm.a11y, go: openAccessibilitySettings }, 6: { done: perm.notif !== false, go: perm.askNotif } }[step];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: step === 1 ? stateTint.clear : color.bg, paddingHorizontal: space.gutter }}>
      {step > 1 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 52 }}>
          <IconButton label="뒤로" onPress={() => setStep(step - 1)}><ChevronLeft size={22} color={color.ink} /></IconButton>
          <View style={{ flex: 1 }}><Bar ratio={(step - 1) / (STEPS - 1)} h={6} fill={color.ink} /></View>
          {step >= 7 && step < STEPS ? <Press onPress={next} label="건너뛰기"><Text v="label" c={color.inkSub}>건너뛰기</Text></Press> : <View style={{ width: 44 }} />}
        </View>
      ) : null}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: space.xxl, paddingBottom: space.xl, gap: space.xl }} keyboardShouldPersistTaps="handled">
        {step === 1 && (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.l }}>
            <Mascot mood="clear" size={200} />
            <Text v="title" center>폰 대신 공부,{'\n'}같이 해 볼까?</Text>
            <Text v="body" c={color.inkSub} center>집중 타이머와 하루 화면 시간을 한곳에서.</Text>
          </View>
        )}
        {step === 2 && (
          <>
            <Text v="title">요즘 하루에 폰을{'\n'}얼마나 봐요?</Text>
            <View style={{ gap: space.s }}>
              {ANSWERS.map((m, i) => {
                const on = answer === m;
                return (
                  <Press key={m} label={formatMinutes(m)} onPress={() => setAnswer(m)} style={{ height: 56, borderRadius: radius.m, paddingHorizontal: space.l, justifyContent: 'center', backgroundColor: color.surface, borderWidth: 2, borderColor: on ? color.ink : 'transparent' }}>
                    <Text v="bodyStrong">{i === ANSWERS.length - 1 ? '8시간 넘게' : `${formatMinutes(m)} 쯤`}</Text>
                  </Press>
                );
              })}
            </View>
          </>
        )}
        {step === 3 && (
          <>
            <Text v="title">{formatMinutes(recommendLimit(answer))}부터{'\n'}시작해요</Text>
            <Text v="body" c={color.inkSub}>지금보다 한 칸만 낮췄어요. 잘 지키면 Fokko가 한 칸 더 내려 보자고 할게요.</Text>
            <Card style={{ gap: space.m }}>
              {LIMIT_LADDER.map((m) => (
                <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: m === recommendLimit(answer) ? color.accent : color.line }} />
                  <Text v={m === recommendLimit(answer) ? 'bodyStrong' : 'body'} c={m === recommendLimit(answer) ? color.ink : color.inkFaint}>{formatMinutes(m)}</Text>
                  {m === answer ? <Chip text="지금" /> : null}
                </View>
              ))}
            </Card>
          </>
        )}
        {step === 4 && <PermStep Icon={Smartphone} title={'화면 시간을 재려면\n사용 정보 접근이 필요해요'} body="열리는 설정 화면에서 Fokko를 찾아 허용하고 돌아오면 돼요. 어떤 앱을 몇 분 썼는지만 세요." done={perm.usage} note="허용 안 해도 쓸 수 있지만, 사용 시간이 0으로 보이고 하루 한계로는 잠기지 않아요. 기록은 이 폰 안에만 있어요." />}
        {step === 5 && <PermStep Icon={ShieldCheck} title={'앱을 잠그려면\n‘Fokko 앱 잠금’을 켜 주세요'} body="설정 › 접근성 › 설치된 앱 › Fokko 앱 잠금. 잠긴 앱이 열리면 Fokko가 앞에 나와요." done={perm.a11y} note={Platform.OS === 'ios' ? "iPhone은 이 단계 대신 '측정할 앱: 모든 앱'을 골라요." : '앞에 뜬 앱 이름을 봐요. 허용 안 하면 시간은 재지만 잠그지는 못해요.'} />}
        {step === 6 && <PermStep Icon={Bell} title={'집중이 끝나면\n알려 드릴까요?'} body="집중 타이머가 끝났을 때와 하루 한계가 가까울 때 알림을 보내요." done={perm.notif === true} note="나중에 휴대폰 설정에서 언제든 바꿀 수 있어요." />}
        {step === 7 && (
          <>
            <Text v="title">자꾸 손이 가는 앱을{'\n'}골라요</Text>
            <Text v="body" c={color.inkSub}>한계를 넘거나 잠금 시간·집중 중이면 이 앱들이 잠겨요.</Text>
            <AppPicker items={lockItems} sel={lockedSel} onChange={setLocked} />
          </>
        )}
        {step === 8 && (
          <>
            <Text v="title">공부할 때 쓰는 앱은{'\n'}빼 둘게요</Text>
            <Text v="body" c={color.inkSub}>사전·인강 앱은 시간도 안 세고 잠그지도 않아요. 없으면 그냥 넘어가요.</Text>
            <AppPicker items={studyItems} sel={study} onChange={setStudy} />
          </>
        )}
        {step === 9 && (
          <>
            <Mascot mood="ask" size={96} />
            <Text v="title">쇼츠·릴스·웹툰 연속 시청{'\n'}막기, 켤까요?</Text>
            <Text v="body" c={color.inkSub}>쇼츠·릴스를 3분 넘게 보거나, 영상을 자꾸 넘기거나, 웹툰을 3화 연달아 보면 Fokko가 한 번 물어봐요.</Text>
            <Card style={{ gap: space.l }}>
              {[
                [ScanEye, '켜면 화면을 조금 읽어요', '유튜브·인스타에서 쇼츠·릴스 화면인지, 웹툰 앱에서 회차 화면이 열렸는지만 확인해요'],
                [EyeOff, '본 내용은 남기지 않아요', '무슨 영상·웹툰을 봤는지 저장하거나 보내지 않아요'],
              ].map(([Icon, t, d]) => {
                const I = Icon as typeof Smartphone;
                return (
                  <View key={t as string} style={{ flexDirection: 'row', gap: space.m }}>
                    <I size={22} color={color.accent} />
                    <View style={{ flex: 1, gap: 2 }}><Text v="bodyStrong">{t as string}</Text><Text v="label" c={color.inkSub}>{d as string}</Text></View>
                  </View>
                );
              })}
            </Card>
            <Text v="caption" c={color.inkFaint}>실험 기능이라 앱이 업데이트되면 가끔 못 알아챌 수 있어요. 설정 › 캐릭터가 말려 주기에서 언제든 끄고 켤 수 있어요. iPhone은 사파리 확장으로 사파리 안에서만 돼요.</Text>
          </>
        )}
      </ScrollView>
      <View style={{ paddingBottom: space.xl, gap: space.s }}>
        {step === STEPS ? (
          <>
            <Button kind="dark" title="켜기" onPress={() => finish(true)} />
            <Button kind="ghost" title="나중에" onPress={() => finish(false)} />
          </>
        ) : permStep && !permStep.done ? (
          <>
            <Button kind="dark" title={step === 6 ? '알림 허용' : '허용하러 가기'} onPress={permStep.go} />
            <Button kind="ghost" title="나중에 할게요" onPress={next} />
          </>
        ) : (
          <Button kind="dark" title={step === 1 ? '시작하기' : step === 7 ? `${lockedSel.length}개 잠그기` : '다음'} onPress={next} />
        )}
      </View>
    </SafeAreaView>
  );
}
