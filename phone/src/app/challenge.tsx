// 챌린지 참여권 화면(항목 119). 참여 중: 남색 밤 칸(몇 주째·도장 7칸) → 오늘 미션 → 이번 주 폰 사용 → 실패 방어권 → 규칙·다음 주.
// 새 판정(성공·방어권 씀·끝)이 있으면 맨 위에 알려 준다. 참여 전·끝난 뒤: 규칙과 참여 버튼. 규칙 숫자는 domain/challenge.
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Check, ChevronDown, Circle, Moon, ShieldCheck, X } from 'lucide-react-native';
import { Button, Card, IconButton, RunLine, Screen, Text } from '@/ui/kit';
import { color, font, radius, space } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { challengeMin, keepMode, levelOf, MIN_WEEKS, SHIELD_EVERY, SHIELD_MAX, SHIELD_START, shortfalls, stampsNeed, stampsThisWeek, targetAvg, unseen, weekDays, weekEnd, weekScreen, type ChallengeRun, type Mission, type WeekResult } from '@/domain/challenge';
import { LIST_PRICE_KRW } from '@/domain/plus';
import { useSettings, updateSettings } from '@/data/settings';
import { dev, now, refreshChallenge, seeResults, todayMissions } from '@/data/challenge';
import { isDevBuild } from '@/data/purchases';
import { refreshPlus } from '@/data/plus';

const won = (n: number) => `₩${n.toLocaleString('ko-KR')}`;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

export default function Challenge() {
  const s = useSettings();
  const run = s.challenge;
  // 열었을 때 새 결과부터 보여 준다(본 것으로 표시해도 이 화면에선 남는다). 시험 스위치로 넘긴 주도 여기에
  const [from, setFrom] = useState(() => unseen(run)[0]?.week ?? Infinity);
  useEffect(() => { void refreshChallenge().then(seeResults); }, []);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const active = run?.status === 'active';
  const last = run?.results.filter((r) => r.week >= from).at(-1);

  return (
    <Screen bottomInset={48} footer={active ? undefined : (
      <>
        {s.storePlus ? null : <Button kind="hero" title={run ? `다시 참여하기 · ${won(LIST_PRICE_KRW.challenge)}` : `챌린지 참여하기 · ${won(LIST_PRICE_KRW.challenge)}`} onPress={() => router.replace({ pathname: '/plus', params: { plan: 'challenge' } })} />}
        {run && !s.storePlus ? <Button kind="ghost" title="월·연·평생 이용권 보기" onPress={() => router.replace('/plus')} /> : null}
      </>
    )}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text v="caption" c={color.inkSub} style={{ letterSpacing: 1 }}>Fokko 챌린지</Text>
        <IconButton label="닫기" onPress={close}><X size={22} color={color.inkSub} /></IconButton>
      </View>

      {last ? <ResultNote res={last} run={run!} /> : null}
      {active ? <Active run={run} /> : <Intro run={run} />}
      {isDevBuild() ? <DevPanel run={run} devNoPlus={s.devNoPlus} onWeek={() => { if (run) setFrom(run.week); seeResults(); }} /> : null}
    </Screen>
  );
}

/** 새 판정 알림: 성공 / 방어권으로 이어 감 / 끝. 모자란 것만 말한다 */
function ResultNote({ res, run }: { res: WeekResult; run: ChallengeRun }) {
  const short = shortfalls(res);
  const why = res.forced ? '시험 스위치로 넘긴 주예요.' : '';
  if (res.shieldUsed) {
    return (
      <Card tint="butter" style={{ gap: space.s }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
          <ShieldCheck size={22} color={color.mustard} fill={color.mustardSoft} strokeWidth={1.75} />
          <Text v="bodyStrong" c={color.ink}>실패 방어권을 썼어요</Text>
        </View>
        <Text v="label" c={color.inkSub}>{`${res.week}주째는 ${short.length ? `${short.join(', ')}로 ` : ''}목표에 못 미쳤지만, 방어권 덕분에 연속이 이어져요. 이번 주도 추가 결제 없이 플러스를 써요.`}</Text>
      </Card>
    );
  }
  if (res.ok) {
    return (
      <Card tone="accent" style={{ gap: space.xs }}>
        <Text v="bodyStrong" c={color.accent}>{`${res.week}주째 성공! ${res.week + 1}주째도 추가 결제 없이 이어져요`}</Text>
        <Text v="label" c={color.inkSub}>{res.shieldEarned ? `${SHIELD_EVERY}주 연속 성공으로 실패 방어권 1개를 받았어요.` : why || `지난주 도장 ${res.stamps}개${res.screenAvg !== null && res.target !== null ? ` · 폰 하루 평균 약 ${challengeMin(res.screenAvg)}` : ''}`}</Text>
      </Card>
    );
  }
  return (
    <Card style={{ gap: space.s }}>
      <Text v="bodyStrong">{`챌린지가 ${res.week}주째에서 끝났어요`}</Text>
      {short.length ? <Text v="label" c={color.inkSub}>{`모자랐던 것: ${short.join(', ')}`}</Text> : why ? <Text v="label" c={color.inkSub}>{why}</Text> : null}
      <Text v="label" c={color.inkSub}>{`플러스도 함께 끝났고, 다시 결제되지 않아요.${run.best ? ` 가장 길게 이어 간 기록은 ${run.best}주째예요.` : ''}`}</Text>
    </Card>
  );
}

function Active({ run }: { run: ChallengeRun }) {
  const s = useSettings();
  const t = now();
  const days = weekDays(run);
  const today = days.findIndex((d) => d <= t && t < d + 86_400_000);
  const left = Math.max(0, Math.ceil((weekEnd(run) - t) / 86_400_000));
  const need = stampsNeed(run.baselineMin, run.week);
  const got = stampsThisWeek(run);
  const target = targetAvg(run.baselineMin, run.week);
  const scr = weekScreen(run, Math.min(t, weekEnd(run)));
  const missions = todayMissions(s, run, t);
  const lv = levelOf(run.week), nextLv = levelOf(run.week + 1), nextTarget = targetAvg(run.baselineMin, run.week + 1);
  return (
    <>
      {/* 밤 달리기 칸: 몇 주째 + 도장 7칸 */}
      <View style={{ backgroundColor: color.night, borderRadius: radius.l, padding: space.xl, gap: space.l }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View style={{ gap: 2 }}>
            <Text v="caption" c={color.nightSub}>{run.week === 1 ? '참여권 첫 주' : '추가 결제 없이 이어 가는 중'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text v="hero" c={color.nightInk} style={{ fontFamily: font.num, fontSize: 56, lineHeight: 60 }}>{run.week}</Text>
              <Text v="bodyStrong" c={color.nightInk} style={{ fontFamily: font.serif, marginLeft: 4 }}>주째</Text>
            </View>
          </View>
          <Text v="caption" c={color.nightSub}>{t < run.weekStart ? '내일부터 7일' : left <= 1 ? '오늘 밤 판정' : `판정까지 ${left}일`}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} accessible accessibilityLabel={`이번 주 도장 ${got}개, ${need}개 필요`}>
          {days.map((d, i) => {
            const on = run.stamped.includes(d), now_ = i === today;
            return (
              <View key={d} style={{ alignItems: 'center', gap: 6 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.nightSage : 'transparent', borderWidth: on ? 0 : 1, borderColor: now_ ? color.nightInk : color.nightLine }}>
                  {on ? <Check size={18} color={color.night} strokeWidth={2.5} /> : null}
                </View>
                <Text v="caption" c={now_ ? color.nightInk : color.nightSub}>{DOW[new Date(d).getDay()]}</Text>
              </View>
            );
          })}
        </View>
        <RunLine ratio={got / need} done={color.nightSage} rest={color.nightLine} />
        {/* 성공 조건 둘을 한곳에 */}
        <View style={{ gap: 4 }}>
          <Cond ok={got >= need} text={got >= need ? `도장 ${got}/${need} · 채웠어요` : `도장 ${got}/${need} · ${need - got}개 더`} />
          {target !== null ? <Cond ok={scr.avg !== null && scr.avg <= target} text={`폰 하루 평균 ${scr.avg !== null ? `약 ${challengeMin(scr.avg)}` : '—'} / ${challengeMin(target)} 이하${keepMode(run.baselineMin, run.week) ? ' 유지' : ` (${lv.cutPct}% 줄이기)`}`} /> : <Cond ok text="첫 주는 폰 사용 기준을 재는 주라 도장만 봐요" />}
        </View>
        <Text v="caption" c={color.nightSub}>{`둘 다 이루면 다음 주도 추가 결제 없이 이어져요. ${nextTarget !== null && nextTarget !== target ? `다음 주는 ${nextLv.cutPct}%로 조금 어려워져요.` : nextLv.stamps > lv.stamps ? `다음 주는 도장 ${nextLv.stamps}개로 조금 어려워져요.` : ''}`}</Text>
      </View>

      <View style={{ gap: space.m }}>
        <Text v="heading">오늘 미션 <Text v="label" c={color.inkSub}>· 셋 중 둘이면 도장, 자동으로 체크돼요</Text></Text>
        {missions.map((m) => <MissionRow key={m.id} m={m} />)}
      </View>

      <Text v="caption" c={color.inkSub}>{run.platform === 'ios' ? '폰 사용은 Apple 스크린 타임 기준이에요(15~30분 단위 어림).' : '폰 사용은 이 폰의 사용 정보 기준이에요.'}</Text>

      <ShieldRow run={run} />
    </>
  );
}

function Cond({ ok, text }: { ok: boolean; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
      {ok ? <Check size={14} color={color.nightSage} strokeWidth={2.5} /> : <Circle size={6} color={color.nightSub} fill={color.nightSub} style={{ marginHorizontal: 4 }} />}
      <Text v="label" c={ok ? color.nightInk : color.nightSub}>{text}</Text>
    </View>
  );
}

function MissionRow({ m }: { m: Mission }) {
  const done = m.state === 'done';
  const icon = done ? <Check size={16} color={color.onAccent} strokeWidth={2.5} /> : m.state === 'keeping' ? <Moon size={14} color={color.accent} strokeWidth={1.75} /> : m.state === 'missed' ? <X size={14} color={color.iconDim} strokeWidth={2} /> : <Circle size={6} color={color.iconDim} fill={color.iconDim} />;
  const sub = { done: '했어요', keeping: '지키는 중 · 자정에 확정', missed: '오늘은 못 했어요', todo: '' }[m.state];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 52, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: done ? color.wash : color.surface }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? color.accent : 'transparent', borderWidth: done ? 0 : 1, borderColor: color.calmEdge }}>{icon}</View>
      <Text v="bodyStrong" c={m.state === 'missed' ? color.inkSub : color.ink} style={{ flex: 1 }}>{m.title}</Text>
      {sub ? <Text v="caption" c={done ? color.accent : color.inkSub}>{sub}</Text> : null}
    </View>
  );
}

/** 실패 방어권(집중 연속의 '프리즈'와 다른 것: 방패·머스터드) */
function ShieldRow({ run }: { run: ChallengeRun }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }} accessible accessibilityLabel={`실패 방어권 ${run.shield}개`}>
      <ShieldCheck size={26} color={run.shield ? color.mustard : color.iconDim} fill={run.shield ? color.mustardSoft : 'transparent'} strokeWidth={1.6} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text v="bodyStrong" c={run.shield ? color.mustard : color.ink}>{run.shield ? `실패 방어권 ${run.shield}개` : '실패 방어권 없음'}</Text>
        <Text v="caption" c={color.inkSub}>{`실패한 주에 자동으로 써서 연속을 지켜 줘요. ${run.shield >= SHIELD_MAX ? `최대 ${SHIELD_MAX}개까지 가질 수 있어요.` : `${SHIELD_EVERY}주 연속 성공하면 다시 1개 · 지금 ${run.clean}/${SHIELD_EVERY}`}`}</Text>
      </View>
    </View>
  );
}

/** 참여 전·끝난 뒤: 규칙. 핵심 3줄만 크게, 나머지는 '자세히' */
function Intro({ run }: { run: ChallengeRun | null }) {
  const [more, setMore] = useState(false);
  const main = [
    ['매일', '미션 셋 중 둘을 하면 도장 1개'],
    ['매주', `도장 ${levelOf(1).stamps}개 + 폰 하루 평균 ${levelOf(1).cutPct}% 줄이기`],
    ['결과', `최소 ${MIN_WEEKS}주 보장. 성공하면 추가 결제 없이 계속, 방어권 없이 실패하면 그 주 끝에 끝나요`],
  ];
  const rest = [
    ['참여권', `${won(LIST_PRICE_KRW.challenge)} 한 번 · 플러스 최소 ${MIN_WEEKS}주 · 자동 결제 없음`],
    ['난이도', `매주 조금씩 올라 최대 ${levelOf(99).cutPct}% 줄이기. 하루 2시간 아래가 되면 더 줄이지 않고 유지만 해요`],
    ['실패 방어권', `처음 ${SHIELD_START}개. 써서 없어졌으면 ${SHIELD_EVERY}주 연속 성공 때 다시 1개(최대 ${SHIELD_MAX}개). 실패한 주에 자동으로 써서 이어 가요`],
    ['기준', '참여하기 전 7일의 폰 사용 평균. 이 폰에서 잰 시간으로 판정해요'],
    ['아이폰', '지난 기록이 모자라면 첫 주는 폰 사용을 재기만 하고, 도장 6개로 판정해요'],
  ];
  const row = ([k, v]: string[], big: boolean) => (
    <View key={k} style={{ flexDirection: 'row', gap: space.m }}>
      <Text v={big ? 'bodyStrong' : 'label'} c={k === '실패 방어권' ? color.mustard : color.inkSub} style={{ width: 84 }}>{k}</Text>
      <Text v={big ? 'body' : 'label'} c={color.ink} style={{ flex: 1 }}>{v}</Text>
    </View>
  );
  return (
    <>
      {run ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.s }}>
          <Text v="title" style={{ flex: 1 }}>{'매주 성공하면\n플러스가 이어져요'}</Text>
          <Mascot mood="praise" size={104} />
        </View>
      )}
      <View style={{ gap: space.l }}>{main.map((r) => row(r, true))}</View>
      {more ? <View style={{ gap: space.m }}>{rest.map((r) => row(r, false))}</View> : (
        <Button kind="ghost" title="자세히" icon={<ChevronDown size={16} color={color.inkSub} />} onPress={() => setMore(true)} />
      )}
    </>
  );
}

/** 개발판 전용 시험 스위치(주인님 폰). 출시 빌드에는 보이지 않는다 */
function DevPanel({ run, devNoPlus, onWeek }: { run: ChallengeRun | null; devNoPlus: boolean; onWeek: () => void }) {
  const act = run?.status === 'active';
  const btn = (title: string, on: () => void, disabled = false) => <Button kind="soft" title={title} onPress={on} disabled={disabled} style={{ flexGrow: 1, height: 44 }} />;
  return (
    <Card style={{ gap: space.s, borderWidth: 1, borderColor: color.line, backgroundColor: color.bg }}>
      <Text v="micro" c={color.inkSub}>시험용 스위치 · 개발판에만 보여요</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {btn(devNoPlus ? '무료인 척 끄기' : '무료인 척(결제 화면 보기)', () => { updateSettings({ devNoPlus: !devNoPlus }); refreshPlus(); })}
        {btn(act ? '참여 중' : '가짜 결제로 참여', dev.start, act)}
        {btn('오늘 도장 찍기', dev.stampToday, !act)}
        {btn('이번 주 성공', () => { dev.week(true); onWeek(); }, !act)}
        {btn('이번 주 실패', () => { dev.week(false); onWeek(); }, !act)}
        {btn(`방어권 ${run?.shield ?? 0}개 → ${((run?.shield ?? 0) + 1) % (SHIELD_MAX + 1)}개`, dev.shield, !run)}
        {btn('기록 지우기', dev.reset, !run)}
      </View>
    </Card>
  );
}
