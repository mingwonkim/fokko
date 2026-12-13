import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppState, Platform, ScrollView, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, CheckCircle2, ChevronLeft, EyeOff, ScanEye, ShieldCheck, Smartphone } from 'lucide-react-native';
import { Bar, Button, Card, Chip, IconButton, Press, Text } from '@/ui/kit';
import { color, radius, space, pastel } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { formatMinutes, LIMIT_LADDER, recommendLimit } from '@/domain/rules';
import { accessibilityState, ESSENTIAL, getSettings, openAccessibilitySettings, updateSettings, useSettings } from '@/data/settings';
import { iosScreenTime, isAuthorized, onAuthChange, requestAuth, SEL } from '@/data/screentime';
import { OpenSettingsButton, SafariStatus, SafariSteps, useSafariLastSeen } from '@/ui/SafariSetup';
import { openUsageAccessSettings } from '@/data/usage';
import { FokkoUsage } from '../../modules/fokko-usage';
import { allApps, lockedApps } from '@/data/fake';
import { AppPicker, namesOf, useInstalledApps } from '@/ui/AppPicker';
import { canUse, lockLimit } from '@/domain/plus';
import { openPaywall } from '@/data/plus';

const WATCH_STEP = 8;
const SAFARI_STEP = 9; // 아이폰만: Safari 확장 켜기 안내(켜기 안내만, 실험 기능 켜짐과 무관)
const STEPS = Platform.OS === 'ios' ? SAFARI_STEP : WATCH_STEP;

/** 권한 상태(설정 화면에서 돌아올 때마다 다시 확인). iOS: usage=스크린 타임 허용, a11y=측정 범위(모든 앱) 고름. 웹 시안은 항상 허용. */
function usePermissions() {
  const read = () => iosScreenTime
    ? { usage: isAuthorized(), a11y: (getSettings().iosPicked.measure ?? 0) > 0 }
    : { usage: FokkoUsage ? FokkoUsage.hasUsageAccess() : true, a11y: accessibilityState() !== 'off' };
  const [p, setP] = useState(read);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') setP(read()); });
    const off = onAuthChange(() => setP(read()));
    return () => { sub.remove(); off(); };
  }, []);
  useFocusEffect(useCallback(() => setP(read()), [])); // iOS 앱 고르기 화면에서 돌아올 때
  return [p, () => setP(read())] as const;
}

const fakeLocked = lockedApps.map((a) => ({ id: a.id, name: a.name, glyph: a.glyph, color: a.color }));
const fakeStudy = allApps.map((a) => ({ id: a.id, name: a.name, group: a.group, glyph: a.glyph, color: a.color }));

function PermStep({ Icon, title, body, done, note }: { Icon: typeof Smartphone; title: string; body: string; done: boolean; note: string }) {
  return (
    <>
      <Icon size={40} color={color.ink} />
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
// 단계마다 주제 색 바탕(시작·한계=하늘, 권한·잠글 앱=보라, 공부 앱=민트, 말려 주기=노랑)
const STEP_BG: Record<number, string> = { 1: pastel.sky.bg, 3: pastel.sky.bg, 4: pastel.lilac.bg, 5: pastel.lilac.bg, 6: pastel.lilac.bg, 7: pastel.mint.bg, 8: pastel.butter.bg };

  const [step, setStep] = useState(Number(params.step ?? 1));
  const [answer, setAnswer] = useState(240);
  const [perm, recheck] = usePermissions();
  const picked = useSettings().iosPicked;
  const s0 = getSettings();
  const [locked, setLocked] = useState<string[]>(s0.locked);
  const [study, setStudy] = useState<string[]>(s0.study);
  const lockItems = useInstalledApps([...ESSENTIAL], fakeLocked); // 필수 앱은 잠글 앱 후보에서 뺀다
  const studyItems = useInstalledApps(locked, fakeStudy);
  // 기본 잠글 앱 중 이 폰에 깔린 것만 센다
  const lockMax = lockLimit(useSettings().plus); // 무료는 2개(플러스 무제한)
  const lockedSel = (FokkoUsage && lockItems ? locked.filter((p) => lockItems.some((a) => a.id === p)) : locked).slice(0, lockMax);
  const finish = (watch: boolean) => {
    const s = getSettings();
    updateSettings({ onboarded: true, ...(watch ? { nudges: { ...s.nudges, shortsReels: true, videoSkipping: true, webtoon: true } } : {}) });
    router.replace('/');
    // 쇼츠·웹툰 말려 주기를 골랐는데 플러스가 아니면 바로 체험 안내(기존 사용자도 같은 길)
    if (getSettings().nudges.shortsReels && !canUse('contentNudge', getSettings().plus)) openPaywall('contentNudge');
  };
  // 말려 주기 고른 뒤: 아이폰은 Safari 확장 단계로, 안드로이드는 끝
  const chooseWatch = (watch: boolean) => {
    if (STEPS === WATCH_STEP) return finish(watch);
    if (watch) { const s = getSettings(); updateSettings({ nudges: { ...s.nudges, shortsReels: true, videoSkipping: true, webtoon: true } }); }
    setStep(SAFARI_STEP);
  };
  const safariSeen = useSafariLastSeen();
  const leave: Record<number, () => void> = {
    3: () => updateSettings({ limitMin: recommendLimit(answer) }),
    // 깔린 앱만 남겨 저장(기본값 중 안 깔린 앱은 뺀다)
    6: () => updateSettings({ locked: lockedSel, lockedNames: { ...getSettings().lockedNames, ...namesOf(lockItems, lockedSel) } }),
    7: () => updateSettings({ study, studyNames: { ...getSettings().studyNames, ...namesOf(studyItems, study) } }),
  };
  // 아이폰 스크린 타임이 이미 허용돼 있으면 그 단계(4)는 건너뛴다
  const next = () => { leave[step]?.(); if (step >= STEPS) return finish(false); setStep(iosScreenTime && step === 3 && isAuthorized() ? 5 : step + 1); };
  // 권한 단계: 아직이면 설정으로 보내고, 돌아오면 확인. 거부해도 '나중에'로 계속 간다.
  const permStep = iosScreenTime
    ? { 4: { done: perm.usage, go: () => { requestAuth().then((ok) => { recheck(); if (ok) setStep(5); }); } }, 5: { done: perm.a11y || !perm.usage, go: () => router.push({ pathname: '/ios-pick', params: { id: SEL.measure } }) } }[step]
    : { 4: { done: perm.usage, go: openUsageAccessSettings }, 5: { done: perm.a11y, go: openAccessibilitySettings } }[step];
  const iosPick = (id: 'locked' | 'study') => (
    <Card style={{ gap: space.m }}>
      <Text v="bodyStrong">{picked[id] ? `${picked[id]}개 골랐어요` : '아직 안 골랐어요'}</Text>
      <Text v="label" c={color.inkSub}>iPhone 고르기 화면에서 앱이나 카테고리를 체크해요.</Text>
      <Button kind="soft" title={picked[id] ? '다시 고르기' : '앱 고르기'} disabled={!perm.usage} onPress={() => router.push({ pathname: '/ios-pick', params: { id } })} />
      {perm.usage ? null : <Text v="caption" c={color.inkFaint}>스크린 타임을 허용해야 고를 수 있어요.</Text>}
    </Card>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: STEP_BG[step] ?? color.bg, paddingHorizontal: space.gutter }}>
      {step > 1 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 52 }}>
          <IconButton label="뒤로" onPress={() => setStep(step - 1)}><ChevronLeft size={22} color={color.ink} /></IconButton>
          <View style={{ flex: 1 }}><Bar ratio={(step - 1) / (STEPS - 1)} /></View>
          {step >= 6 && step < STEPS ? <Press onPress={next} label="건너뛰기"><Text v="label" c={color.inkSub}>건너뛰기</Text></Press> : <View style={{ width: 44 }} />}
        </View>
      ) : null}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: space.xxl, paddingBottom: space.xl, gap: space.xl }} keyboardShouldPersistTaps="handled">
        {step === 1 && (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.l, paddingTop: space.xxxl }}>
            <Animated.View entering={ZoomIn.springify().damping(12)} style={{ alignItems: 'center', marginBottom: space.l }}>
              <Mascot mood="clear" size={220} />
            </Animated.View>
            <Text v="title" center style={{ fontSize: 30, lineHeight: 38 }}>폰 대신 공부,{'\n'}같이 해 볼까?</Text>
            <Text v="body" c={color.inkSub} center>집중 타이머와 하루 화면 시간을 한곳에서.</Text>
          </View>
        )}
        {step === 2 && (
          <>
            <Text v="title">요즘 하루에 폰을{'\n'}얼마나 봐요?</Text>
            <View style={{ borderRadius: radius.m, backgroundColor: color.surface, paddingHorizontal: space.xl }}>
              {ANSWERS.map((m, i) => {
                const on = answer === m;
                return (
                  <Press key={m} label={formatMinutes(m)} onPress={() => setAnswer(m)} style={{ height: 56, flexDirection: 'row', alignItems: 'center', borderBottomWidth: i === ANSWERS.length - 1 ? 0 : 1, borderBottomColor: color.hair }}>
                    <Text v={on ? 'bodyStrong' : 'body'} c={on ? color.ink : color.inkSub} style={{ flex: 1 }}>{i === ANSWERS.length - 1 ? '8시간 넘게' : `${formatMinutes(m)} 쯤`}</Text>
                    {on ? <Check size={20} color={color.ink} strokeWidth={2.25} /> : null}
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
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: m === recommendLimit(answer) ? color.ink : color.line }} />
                  <Text v={m === recommendLimit(answer) ? 'bodyStrong' : 'body'} c={m === recommendLimit(answer) ? color.ink : color.inkFaint}>{formatMinutes(m)}</Text>
                  {m === answer ? <Chip text="지금" /> : null}
                </View>
              ))}
            </Card>
          </>
        )}
        {step === 4 && iosScreenTime && <PermStep Icon={Smartphone} title={'시간을 재고 잠그려면\n스크린 타임이 필요해요'} body="뜨는 창에서 '계속'을 누르고 Face ID 또는 암호로 확인해요. 어떤 앱을 얼마나 썼는지는 이 폰 안에서만 보여요." done={perm.usage} note="iPhone 숫자는 15~30분 단위 어림값이에요. 허용 안 하면 시간도 못 재고 잠그지도 못해요." />}
        {step === 4 && !iosScreenTime && <PermStep Icon={Smartphone} title={'화면 시간을 재려면\n사용 정보 접근이 필요해요'} body="열리는 설정 화면에서 Fokko를 찾아 허용하고 돌아오면 돼요. 어떤 앱을 몇 분 썼는지만 세요." done={perm.usage} note="허용 안 해도 쓸 수 있지만, 사용 시간이 0으로 보이고 하루 한계로는 잠기지 않아요. 기록은 이 폰 안에만 있어요." />}
        {step === 5 && iosScreenTime && <PermStep Icon={ShieldCheck} title={'측정할 앱으로\n‘모든 앱’을 골라요'} body="하루 화면 시간과 한계를 이 범위로 재요. 다음 화면 맨 위 '모든 앱 및 카테고리'를 체크해 주세요." done={perm.a11y} note={perm.usage ? '나중에 홈에서도 고를 수 있어요.' : '스크린 타임을 허용하지 않아서 이 단계는 건너뛰어요.'} />}
        {step === 5 && !iosScreenTime && <PermStep Icon={ShieldCheck} title={'앱을 잠그려면\n‘Fokko 앱 잠금’을 켜 주세요'} body="설정 › 접근성 › 설치된 앱 › Fokko 앱 잠금. 잠긴 앱이 열리면 Fokko가 앞에 나와요." done={perm.a11y} note={Platform.OS === 'ios' ? "iPhone은 이 단계 대신 '측정할 앱: 모든 앱'을 골라요." : '앞에 뜬 앱 이름을 봐요. 허용 안 하면 시간은 재지만 잠그지는 못해요.'} />}
        {step === 6 && (
          <>
            <Text v="title">자꾸 손이 가는 앱을{'\n'}골라요</Text>
            <Text v="body" c={color.inkSub}>한계를 넘거나 잠금 시간·집중 중이면 이 앱들이 잠겨요.</Text>
            {iosScreenTime ? iosPick('locked') : <AppPicker items={lockItems} sel={lockedSel} onChange={setLocked} max={lockMax} onLimit={() => openPaywall('unlimitedLocks')} />}
          </>
        )}
        {step === 7 && (
          <>
            <Text v="title">공부할 때 쓰는 앱은{'\n'}빼 둘게요</Text>
            <Text v="body" c={color.inkSub}>사전·인강 앱은 시간도 안 세고 잠그지도 않아요. 없으면 그냥 넘어가요.</Text>
            {iosScreenTime ? iosPick('study') : <AppPicker items={studyItems} sel={study} onChange={setStudy} />}
          </>
        )}
        {step === 8 && (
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
                    <I size={22} color={color.ink} />
                    <View style={{ flex: 1, gap: 2 }}><Text v="bodyStrong">{t as string}</Text><Text v="label" c={color.inkSub}>{d as string}</Text></View>
                  </View>
                );
              })}
            </Card>
            <Text v="caption" c={color.inkFaint}>실험 기능이라 앱이 업데이트되면 가끔 못 알아챌 수 있어요. 설정 › 캐릭터가 말려 주기에서 언제든 끄고 켤 수 있어요. {iosScreenTime ? 'iPhone은 앱 안을 못 봐서, 고른 앱을 쓴 시간과 사파리 확장으로 어림해요.' : 'iPhone은 사파리 확장으로 사파리 안에서만 돼요.'}</Text>
          </>
        )}
        {step === SAFARI_STEP && (
          <>
            <Text v="title">Safari에서도{'\n'}토끼가 말려 줄게요</Text>
            <Text v="body" c={color.inkSub}>Safari로 쇼츠·릴스·웹툰을 이어 볼 때 토끼가 나와 한 번 물어봐요. 확장을 한 번만 켜 두면 돼요.</Text>
            <SafariSteps />
            <SafariStatus lastSeen={safariSeen} />
          </>
        )}
      </ScrollView>
      <View style={{ paddingBottom: space.xl, gap: space.s }}>
        {step === SAFARI_STEP ? (
          <>
            {safariSeen ? <Button kind="dark" title="다 했어요" onPress={() => finish(false)} /> : <OpenSettingsButton />}
            {safariSeen ? null : <Button kind="ghost" title="나중에 하기" onPress={() => finish(false)} />}
          </>
        ) : step === WATCH_STEP ? (
          <>
            <Button kind="dark" title="켜기" onPress={() => chooseWatch(true)} />
            <Button kind="ghost" title="나중에" onPress={() => chooseWatch(false)} />
          </>
        ) : permStep && !permStep.done ? (
          <>
            <Button kind="dark" title="허용하러 가기" onPress={permStep.go} />
            <Button kind="ghost" title="나중에 할게요" onPress={next} />
          </>
        ) : (
          <Button kind="dark" title={step === 1 ? '시작하기' : step === 6 && !iosScreenTime ? `${lockedSel.length}개 잠그기` : '다음'} onPress={next} />
        )}
      </View>
    </SafeAreaView>
  );
}
