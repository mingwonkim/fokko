// Fokko 플러스 결제 화면(페이월). 플러스 기능을 누르면 여기로 온다(from = 어떤 기능에서 왔는지).
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Platform, View } from 'react-native';
import { BookHeart, CalendarDays, Clapperboard, FileText, Lock, X } from 'lucide-react-native';
import { Button, IconButton, Press, Screen, Text } from '@/ui/kit';
import { color, font, pastel, radius, space, type Tint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { buy, buyChallenge, isDevBuild, loadPrices, manageSubscription, restore, type Prices } from '@/data/purchases';
import { startChallenge } from '@/data/challenge';
import { askNotifPermission } from '@/data/notify';
import { getSettings, setChallenge, setPlus, useSettings } from '@/data/settings';
import { fallbackKrw, FREE_LOCKED_APPS, FREE_NUDGES_PER_DAY, isSub, launchSale, LIST_PRICE_KRW, perMonth, TRIAL_DAYS, yearlySavingPct, type Plan, type PlusFeature } from '@/domain/plus';

const TERMS_URL = 'https://olv.is/fokko/terms';
const PRIVACY_URL = 'https://olv.is/fokko/privacy';
const won = (n: number) => `₩${n.toLocaleString('ko-KR')}`;

const HEAD: Record<PlusFeature | 'default', string> = {
  contentNudge: '쇼츠·릴스·웹툰,\n횟수 없이 말려 줄게요',
  safari: 'Safari에서도\n토끼가 말려 줄게요',
  unlimitedLocks: '잠글 앱을\n마음껏 고르세요',
  history: '지난 기록을\n전부 펼쳐 봐요',
  allRabbits: '토끼 도감을\n전부 열어요',
  default: 'Fokko 플러스로\n더 단단하게',
};

const PERKS: { tint: Tint; Icon: typeof Lock; title: string }[] = [
  Platform.OS === 'ios'
    ? { tint: 'blush', Icon: Clapperboard, title: `말려 주기 무제한·Safari\n(무료는 하루 ${FREE_NUDGES_PER_DAY}번)` }
    : { tint: 'blush', Icon: Clapperboard, title: `말려 주기 무제한\n(무료는 하루 ${FREE_NUDGES_PER_DAY}번)` },
  { tint: 'lilac', Icon: Lock, title: `잠글 앱 무제한\n(무료는 ${FREE_LOCKED_APPS}개)` },
  { tint: 'sky', Icon: CalendarDays, title: '지난 기록 전체' },
  { tint: 'mint', Icon: BookHeart, title: '토끼 도감 전부' },
];

const PLAN_NAME: Record<Plan, string> = { yearly: '연 구독', monthly: '월 구독', lifetime: '평생 이용권', challenge: '챌린지 참여권' };
const SUB_PATH = Platform.OS === 'ios' ? '설정 › Apple 계정 › 구독' : 'Play 스토어 › 결제 및 정기 결제';

export default function Paywall() {
  const { from, plan: askPlan } = useLocalSearchParams<{ from?: PlusFeature; plan?: Plan }>();
  const { storePlus: plus, storePlan: plusPlan, plusPlan: openPlan } = useSettings();
  const viaChallenge = openPlan === 'challenge'; // 챌린지로 플러스가 열린 동안엔 참여권 대신 구독으로 옮길 수 있게
  const [plan, setPlan] = useState<Plan>(askPlan === 'challenge' && !viaChallenge ? 'challenge' : 'yearly');
  const [prices, setPrices] = useState<Prices>({ plans: {}, krw: true });
  const [state, setState] = useState<'loading' | 'ok' | 'fail'>('loading');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fetchPrices = () => loadPrices().then((r) => { setPrices(r); setState((['monthly', 'yearly', 'lifetime'] as const).every((x) => r.plans[x]) ? 'ok' : 'fail'); });
  const load = () => { setState('loading'); void fetchPrices(); };
  useEffect(() => { void fetchPrices(); }, []); // 처음 한 번
  // 스토어 가격을 못 받으면 체험·결제를 약속하지 않는다(웹 시안만 정가로 미리 보기)
  const preview = Platform.OS === 'web';
  // 참여권: 스토어에 상품이 있을 때만(개발판·웹 시안은 정가로 미리 보기)
  const chOn = !viaChallenge && (!!prices.plans.challenge || preview || isDevBuild());
  const usable = plan === 'challenge' ? chOn : state === 'ok' || preview;

  const p = (x: Plan) => prices.plans[x];
  // 스토어 가격을 못 받으면 앱에서 가격을 지어내지 않는다(웹 시안만 원화 정가로 미리 보기)
  const label = (x: Plan) => p(x)?.label ?? (preview ? won(fallbackKrw(x)) : '—');
  const amount = (x: Plan) => (p(x) ? p(x)!.amount : preview ? fallbackKrw(x) : null);
  // 출시 기념 평생권: 기간 안이고 실제 가격이 정가보다 낮을 때만 배지·취소선(원화일 때만 원가를 안다)
  const sale = launchSale();
  const lifeOff = usable && sale.on && prices.krw && (amount('lifetime') ?? Infinity) < LIST_PRICE_KRW.lifetime;
  const trial = (x: Plan) => isSub(x) && (p(x) ? p(x)!.trial : preview); // 체험 표시는 스토어가 자격 있다고 할 때만
  const saving = yearlySavingPct(amount('monthly'), amount('yearly'));
  const yearly = amount('yearly');
  const yearlyNote = [yearly && prices.krw ? `월 ${perMonth(yearly, true).toLocaleString('ko-KR')}원꼴` : null, trial('yearly') ? `${TRIAL_DAYS}일 무료` : null].filter(Boolean).join(' · ');

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const purchase = async () => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    if (plan === 'challenge') {
      const c = await buyChallenge();
      if (typeof c === 'object' && 'id' in c) {
        await startChallenge(c.id);
        await askNotifPermission().catch(() => {});
        setBusy(false);
        router.replace('/challenge');
      } else {
        setBusy(false);
        if (c === 'pending') setMsg('결제 승인을 기다리는 중이에요. 승인되면 바로 시작돼요.');
        else if (c !== 'cancelled') setMsg(c.error);
      }
      return;
    }
    const r = await buy(plan);
    setBusy(false);
    if (r === 'ok') {
      setPlus({ plus: true, plan });
      // 챌린지 참여 중에 구독·평생권으로 옮기면 챌린지는 끝내고 기록만 남긴다(설계 3-4)
      const ch = getSettings().challenge;
      if (ch?.status === 'active') setChallenge({ ...ch, status: 'ended', endedAt: Date.now(), consumed: ch.consumed });
      close();
    } else if (r === 'pending') setMsg('결제 승인을 기다리는 중이에요. 승인되면 바로 열려요.');
    else if (r !== 'cancelled') setMsg(r.error);
  };

  const doRestore = async () => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const r = await restore();
    setBusy(false);
    setPlus(r);
    if (r?.plus) close();
    else setMsg(r === null ? '스토어에 연결하지 못했어요' : '복원할 구매가 없어요');
  };

  const every = plan === 'yearly' ? '1년' : '한 달';
  const cta = !usable ? (state === 'loading' ? '가격을 불러오는 중…' : '가격을 불러오지 못했어요 · 다시 시도') : plan === 'challenge' ? `챌린지 참여하기 · ${label('challenge')}` : plan === 'lifetime' ? `평생 이용권 ${label('lifetime')} 결제` : trial(plan) ? `${TRIAL_DAYS}일 무료로 시작하기` : `${PLAN_NAME[plan]} 시작하기`;
  // 청구액은 버튼 바로 아래 진한 글씨로(체험 문구보다 묻히지 않게), 나머지 자동 갱신 고지는 작은 글씨
  const terms = plan === 'challenge' ? `${label('challenge')} 한 번 결제 · 플러스 최소 2주 · 자동 결제 없음` : plan === 'lifetime' ? `${label('lifetime')} 한 번 결제 · 추가 요금 없음` : `${trial(plan) ? `${TRIAL_DAYS}일 무료 후 ` : ''}${label(plan)}/${plan === 'yearly' ? '년' : '월'} · 언제든 해지`;
  const fine =
    plan === 'challenge'
      ? '처음 받는 실패 방어권 1개 덕분에 1주차에 실패해도 2주차까지 써요. 매주 챌린지에 성공하면 다음 1주가 추가 결제 없이 이어지고, 방어권 없이 실패하면 그 주가 끝날 때 플러스도 끝나요. 다시 결제되지 않아요.'
      : plan === 'lifetime'
      ? '구독이 아니라 다시 결제되지 않아요.'
      : `${trial(plan) ? `${TRIAL_DAYS}일 무료 체험이 끝나면 ` : ''}${every}마다 ${label(plan)} 자동 결제돼요. 다음 결제 24시간 전까지 ${SUB_PATH}에서 해지하지 않으면 자동 갱신돼요.${trial(plan) ? ' 체험 중 해지하면 요금이 나가지 않아요.' : ''}`;

  return (
    <Screen
      bottomInset={24}
      footer={
        plus ? (
          <>
            {plusPlan && plusPlan !== 'lifetime' ? <Button kind="dark" title="구독 관리" onPress={manageSubscription} /> : null}
            <Button kind="ghost" title="닫기" onPress={close} />
          </>
        ) : (
          <>
            {msg ? <Text v="label" c={color.accentInk} center>{msg}</Text> : null}
            <Button kind="hero" title={busy ? '잠시만요…' : cta} onPress={usable ? purchase : load} disabled={busy || state === 'loading'} />
            {usable ? <Text v="label" c={color.ink} center style={{ fontWeight: '700' }}>{terms}</Text> : null}
            {usable ? <Text v="caption" c={color.inkSub} center>{fine}</Text> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' }}>
              <LinkText label="구매 복원" onPress={doRestore} />
              <LinkText label="이용약관" onPress={() => Linking.openURL(TERMS_URL)} />
              <LinkText label="개인정보처리방침" onPress={() => Linking.openURL(PRIVACY_URL)} />
            </View>
          </>
        )
      }>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: -space.xxl }}>
        <IconButton label="닫기" onPress={close}><X size={22} color={color.inkSub} /></IconButton>
      </View>

      {/* 토끼가 제목 옆에 서고, 혜택은 역할 색 2×2 칸 */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.s }}>
        <View style={{ flex: 1, gap: space.s }}>
          <Text v="caption" c={color.inkSub} style={{ letterSpacing: 1 }}>Fokko 플러스</Text>
          <Text v="title">{plus ? '플러스를\n쓰고 있어요' : viaChallenge ? '챌린지로\n플러스를 쓰는 중' : HEAD[from ?? 'default'] ?? HEAD.default}</Text>
          {plus && plusPlan ? <Text v="label" c={color.inkSub}>{PLAN_NAME[plusPlan]} · 모든 기능이 열려 있어요</Text> : null}
        </View>
        <Mascot mood="praise" size={112} />
      </View>

      {/* v6: 혜택은 상자 없이 얇은 선 아이콘 + 한 줄 목록(촘촘하게, 요금제가 한 화면에 다 보이게) */}
      <View style={{ gap: space.s }}>
        {PERKS.map(({ Icon, title }) => (
          <View key={title} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <Icon size={17} color={color.accent} strokeWidth={1.5} />
            <Text v="label" c={color.ink} style={{ flex: 1 }}>{title}</Text>
          </View>
        ))}
      </View>

      {plus ? null : (
        <View style={{ gap: space.l, marginTop: space.s }} accessibilityRole="radiogroup">
          <PlanCard on={plan === 'yearly'} onPress={() => setPlan('yearly')} badge={saving ? `월 구독보다 ${saving}% 저렴` : '가장 인기'} title="연 구독" price={label('yearly')} unit="/년" note={yearlyNote} />
          <PlanCard on={plan === 'monthly'} onPress={() => setPlan('monthly')} title="월 구독" price={label('monthly')} unit="/월" note={trial('monthly') ? `${TRIAL_DAYS}일 무료` : '언제든 해지'} />
          {chOn ? (
            <View style={{ gap: space.xs }}>
              <ChallengeCard on={plan === 'challenge'} onPress={() => setPlan('challenge')} price={label('challenge')} />
              <Press label="챌린지 규칙 보기" onPress={() => router.push('/challenge')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: space.s }}>
                <FileText size={14} color={color.inkSub} strokeWidth={1.6} />
                <Text v="caption" c={color.inkSub} style={{ textDecorationLine: 'underline' }}>챌린지 규칙 보기</Text>
              </Press>
            </View>
          ) : null}
          <PlanCard on={plan === 'lifetime'} onPress={() => setPlan('lifetime')} badge={lifeOff ? `출시 기념 · ${sale.until}까지` : undefined} badgeTint="butter" title="평생 이용권" price={label('lifetime')} was={lifeOff ? won(LIST_PRICE_KRW.lifetime) : undefined} note="구독 없이 한 번만 결제" />
        </View>
      )}
    </Screen>
  );
}

/** 챌린지 참여권 카드: 남색 밤 칸(밤 달리기) + 머스터드 배지. 다른 요금제와 한눈에 구분되게 */
function ChallengeCard({ on, onPress, price }: { on: boolean; onPress: () => void; price: string }) {
  return (
    <Press onPress={onPress} label={`챌린지 참여권 ${price} 한 번. 플러스 최소 2주 보장. 매주 성공하면 추가 결제 없이 계속. 자동 결제 없음`} style={{ borderRadius: radius.m, borderWidth: 2, borderColor: on ? color.nightSage : color.night, backgroundColor: color.night, paddingHorizontal: space.l, paddingVertical: space.l, paddingTop: space.xl, gap: space.s }}>
      <View style={{ position: 'absolute', top: -13, left: space.l, backgroundColor: pastel.butter.mid, borderRadius: radius.pill, paddingHorizontal: space.m, height: 24, justifyContent: 'center' }}>
        <Text v="caption" c={pastel.butter.ink} style={{ fontWeight: '800' }}>최소 2주 보장</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? color.nightSage : color.nightLine, alignItems: 'center', justifyContent: 'center' }}>
          {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color.nightSage }} /> : null}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="bodyStrong" c={color.nightInk} style={{ fontWeight: '800' }}>챌린지 참여권</Text>
          <Text v="caption" c={color.nightSage} style={{ fontWeight: '700' }}>한 번 · 성공하면 추가 결제 없이 계속</Text>
        </View>
        <Text v="heading" c={color.nightInk} num style={{ fontFamily: font.num, fontWeight: '400' }}>{price}</Text>
      </View>
      <Text v="caption" c={color.nightSub}>실패 방어권 1개를 들고 시작해서 1주차에 실패해도 2주차까지 써요. 매주 성공하면 다음 주 플러스가 추가 결제 없이 이어져요.</Text>
    </Press>
  );
}

function PlanCard({ on, onPress, badge, badgeTint, title, price, was, unit, note }: { on: boolean; onPress: () => void; badge?: string; badgeTint?: Tint; title: string; price: string; was?: string; unit?: string; note: string }) {
  const bt = badgeTint ? { bg: pastel[badgeTint].mid, fg: pastel[badgeTint].ink, edge: pastel[badgeTint].strong } : { bg: color.accentFill, fg: color.onAccent, edge: color.accentEdge };
  const tone = on
    ? { backgroundColor: color.bg, borderColor: color.accent, borderBottomColor: color.accent }
    : { backgroundColor: color.surface, borderColor: color.line, borderBottomColor: color.edge };
  return (
    <Press onPress={onPress} label={`${title} ${was ? `정가 ${was}에서 ` : ''}${price}${unit ?? ''} ${badge ?? ''} ${note}`} style={[{ minHeight: 64, borderRadius: radius.m, borderWidth: 1, paddingHorizontal: space.l, paddingVertical: space.m, paddingTop: badge ? space.l : space.m, flexDirection: 'row', alignItems: 'center', gap: space.m }, tone]}>
      {badge ? (
        <View style={{ position: 'absolute', top: -13, left: space.l, backgroundColor: bt.bg, borderRadius: radius.pill, paddingHorizontal: space.m, height: 24, justifyContent: 'center' }}>
          <Text v="caption" c={bt.fg} style={{ fontWeight: '800' }}>{badge}</Text>
        </View>
      ) : null}
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? color.accent : color.off, alignItems: 'center', justifyContent: 'center' }}>
        {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color.accent }} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text v="bodyStrong" style={{ fontWeight: '800' }}>{title}</Text>
        {note ? <Text v="caption" c={on ? color.accent : color.inkSub} style={{ fontWeight: '700' }}>{note}</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        {was ? <Text v="caption" c={color.inkSub} num>정가 <Text v="caption" c={color.inkSub} num style={{ textDecorationLine: 'line-through' }}>{was}</Text></Text> : null}
        <Text v="heading" c={color.inkStrong} num style={{ fontFamily: font.num, fontWeight: '400' }}>{price}<Text v="label" c={color.inkSub}>{unit ?? ''}</Text></Text>
      </View>
    </Press>
  );
}

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} label={label} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.s }}>
      <Text v="caption" c={color.inkSub} style={{ textDecorationLine: 'underline' }}>{label}</Text>
    </Press>
  );
}
