// 집중 준비: 첫 걸음 카드(evidence 6절) + 길이 선택(9절) + 시동 걸기(3·4절) + 폰 멀리 두기·알림 보류(11절).
// 모두 고르지 않아도 바로 시작할 수 있게 — 입력 부담이 시작을 막지 않도록 빈칸은 그냥 넘어간다.
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { AppState, Platform, TextInput, View } from 'react-native';
import { BellOff, Check, Footprints, Hand, Play, Trees } from 'lucide-react-native';
import { Button, Card, Press, Quote, Screen, Seg, Stepper, Text, Toggle, TopBar } from '@/ui/kit';
import { Tape } from '@/ui/props';
import { color, radius, size, space, type, pastel } from '@/ui/tokens';
import { FOCUS_LENGTHS, TRIAL_MIN } from '@/domain/habits';
import { LEN_MAX, LEN_MIN, LEN_STEP } from '@/domain/records';
import { canHoldNotifications, openHoldSettings, startFocus, updateSettings, useSettings } from '@/data/settings';
import { nativeUsage } from '@/data/usage';
import { lineOf } from '@/domain/motivation';

const ACTION_EX = ['책 펴고 첫 문제 읽기', '노트 새 쪽에 제목 쓰기', '인강 재생 누르기'];
const IFTHEN_EX = ['물 한 모금 마시기', '문제 하나 더 풀기', '숨 세 번 쉬기'];
type Warm = 'now' | 'move' | 'walk';

function Field({ label, value, onChange, placeholder, examples, prefix }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; examples: string[]; prefix?: string }) {
  return (
    <View style={{ gap: space.m }}>
      <Text v="caption" c={color.inkSub}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, height: 54, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line, borderBottomWidth: 3, borderBottomColor: color.edge }}>
        {prefix ? <Text v="bodyStrong" c={color.inkSub}>{prefix}</Text> : null}
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={color.inkFaint} accessibilityLabel={label} style={{ flex: 1, ...type.body, color: color.ink, paddingVertical: space.m }} />
      </View>
      {examples.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
        {examples.map((e) => (
          <Press key={e} label={e} onPress={() => onChange(e)} style={{ paddingHorizontal: space.m, height: 36, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: value === e ? pastel.blush.edge : color.surfaceMuted }}>
            <Text v="caption" c={value === e ? color.inkStrong : color.ink} style={value === e ? { fontWeight: '700' } : undefined}>{e}</Text>
          </Press>
        ))}
      </View> : null}
    </View>
  );
}

function useHoldAccess() {
  const [ok, setOk] = useState(canHoldNotifications);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') setOk(canHoldNotifications()); });
    return () => sub.remove();
  }, []);
  return ok;
}

export default function FocusStart() {
  const s = useSettings();
  const [task, setTask] = useState(s.task);
  const [taskId, setTaskId] = useState<string | undefined>(() => s.tasks.find((t) => !t.doneAt && t.title === s.task)?.id);
  const pending = s.tasks.filter((t) => !t.doneAt).slice(-6).reverse();
  const [action, setAction] = useState(s.firstAction);
  const [ifThen, setIfThen] = useState(s.ifThen);
  const [warm, setWarm] = useState<Warm>('now');
  const [away, setAway] = useState(false);
  const [showIf, setShowIf] = useState(!!s.ifThen);
  const hold = useHoldAccess();

  const go = (trial: boolean) => {
    updateSettings({ task: task.trim() || s.task, firstAction: action.trim(), ifThen: ifThen.trim() });
    if (warm !== 'now') return router.replace({ pathname: '/warmup', params: { mode: warm, trial: trial ? '1' : '' } });
    startFocus(trial ? TRIAL_MIN : s.focusLen, task.trim() || s.task, Date.now(), { trial, ...(taskId && pending.some((t) => t.id === taskId && t.title === task.trim()) ? { taskId } : {}) });
    router.replace('/focus');
  };

  return (
    <Screen sky={pastel.blush.edge} bottomInset={24} footer={<>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <View style={{ flex: 2 }}><Button kind="hero" title={warm === 'now' ? `시작 · ${s.focusLen}분` : `${warm === 'move' ? '몸 풀기' : '산책'}부터 · ${s.focusLen}분`} icon={<Play size={18} color={color.onAccent} fill={color.onAccent} />} onPress={() => go(false)} /></View>
        <View style={{ flex: 1 }}><Button kind="soft" title={`딱 ${TRIAL_MIN}분만`} onPress={() => go(true)} style={{ height: size.hero }} /></View>
      </View>
    </>}>
      <TopBar title="집중 준비" onBack={() => router.back()} />
      <Quote line={lineOf('beforeFocus')} label="집중 전" v="label" c={color.inkSub} />

      <View style={{ gap: space.xxl }}>
        <Field label="무엇을" value={task} onChange={(v) => { setTask(v); setTaskId(undefined); }} placeholder="과목·과제 하나" examples={[]} />
        {pending.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m, marginTop: -space.m }}>
            {pending.map((t) => (
              <Press key={t.id} label={`할 일 고르기: ${t.title}`} onPress={() => { setTask(t.title); setTaskId(t.id); if (t.tag) updateSettings({ tagId: t.tag }); }} style={{ paddingHorizontal: space.m, height: 36, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: taskId === t.id ? pastel.blush.edge : color.surfaceMuted }}>
                <Text v="caption" c={taskId === t.id ? color.inkStrong : color.ink} lines={1} style={taskId === t.id ? { fontWeight: '700', maxWidth: 220 } : { maxWidth: 220 }}>{t.title}</Text>
              </Press>
            ))}
          </View>
        ) : null}
        {s.tags.length ? (
          <View style={{ gap: space.m }}>
            <Text v="caption" c={color.inkSub}>태그</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
              {[{ id: null, name: '없음' }, ...s.tags].map((g) => (
                <Press key={g.id ?? 'none'} label={`태그 ${g.name}`} onPress={() => updateSettings({ tagId: g.id })} style={{ paddingHorizontal: space.m, height: 36, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: s.tagId === g.id ? pastel.lilac.edge : color.surfaceMuted }}>
                  <Text v="caption" c={s.tagId === g.id ? color.inkStrong : color.ink} style={s.tagId === g.id ? { fontWeight: '700' } : undefined}>{g.name}</Text>
                </Press>
              ))}
            </View>
          </View>
        ) : null}
        {/* v5: 첫 행동만 테이프 붙인 쪽지로 강조(설계서 4절) */}
        <View style={{ backgroundColor: color.paper, borderWidth: 1.5, borderColor: color.noteLine, borderRadius: 8, padding: space.l, paddingTop: space.xl, marginTop: space.s }}>
          <View style={{ position: 'absolute', top: -8, left: 0, right: 0, alignItems: 'center' }}><Tape w={56} /></View>
          <Field label="첫 행동 하나" value={action} onChange={setAction} placeholder="손이 바로 움직일 만큼 작게" examples={ACTION_EX} />
        </View>
        {showIf ? <Field label="폰을 집고 싶으면" prefix="→" value={ifThen} onChange={setIfThen} placeholder="대신 할 일 한 가지" examples={IFTHEN_EX} />
          : <Press label="폰을 집고 싶을 때 대신 할 일 정하기" onPress={() => setShowIf(true)} style={{ height: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Text v="caption" c={color.inkSub}>+ 폰을 집고 싶을 때 대신 할 일 정하기</Text></Press>}
      </View>

      <View style={{ gap: space.m }}>
        <Text v="caption" c={color.inkSub}>얼마나</Text>
        <Seg items={FOCUS_LENGTHS.map((m) => ({ v: m as number, t: `${m}분` }))} value={s.focusLen} onChange={(focusLen) => updateSettings({ focusLen })} />
        <View style={{ alignItems: 'center' }}>
          <Stepper label="집중 길이" value={s.focusLen} step={LEN_STEP} min={LEN_MIN} max={LEN_MAX} onChange={(focusLen) => updateSettings({ focusLen })} />
        </View>
      </View>

      <View style={{ gap: space.m }}>
        <Text v="caption" c={color.inkSub}>시동 걸기</Text>
        <Seg<Warm>
          items={[
            { v: 'now', t: '바로' },
            { v: 'move', t: '몸 풀기', icon: <Footprints size={16} color={warm === 'move' ? color.ink : color.inkSub} /> },
            { v: 'walk', t: '산책', icon: <Trees size={16} color={warm === 'walk' ? color.ink : color.inkSub} /> },
          ]}
          value={warm}
          onChange={setWarm}
        />
        {warm !== 'now' ? <Text v="caption" c={color.inkSub}>{warm === 'move' ? '3~10분 몸을 움직이고, 끝나면 바로 집중이 시작돼요.' : '10~20분 밖을 걷고, 끝나면 바로 집중이 시작돼요.'}</Text> : null}
      </View>

      <Card style={{ paddingVertical: space.xs }}>
        <Press label="폰을 다른 방이나 가방에 두기" onPress={() => setAway(!away)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.row, borderBottomWidth: 1, borderBottomColor: color.hair }}>
            <Hand size={20} color={color.inkSub} />
            <View style={{ flex: 1 }}>
              <Text v="bodyStrong">폰은 다른 방이나 가방에</Text>
              <Text v="caption" c={color.inkSub}>시작을 누른 뒤 손 닿지 않게 둬요</Text>
            </View>
            <View style={{ width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: away ? pastel.blush.edge : 'transparent', borderWidth: away ? 0 : 2, borderColor: color.line }}>
              {away ? <Check size={18} color={color.inkStrong} strokeWidth={2.5} /> : null}
            </View>
          </View>
        </Press>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: size.row }}>
          <BellOff size={20} color={color.inkSub} />
          {nativeUsage ? (
            hold ? (
              <>
                <View style={{ flex: 1 }}>
                  <Text v="bodyStrong">집중하는 동안 알림 보류</Text>
                  <Text v="caption" c={color.inkSub}>끝나면 원래대로 돌아가요</Text>
                </View>
                <Toggle label="집중하는 동안 알림 보류" value={s.dnd} onChange={(dnd) => updateSettings({ dnd })} />
              </>
            ) : (
              <Press label="알림 보류 허용하기" onPress={openHoldSettings} style={{ flex: 1 }}>
                <Text v="bodyStrong">알림 보류하려면 허용이 필요해요</Text>
                <Text v="caption" c={color.ink}>설정 › 방해 금지 권한 › Fokko 켜기 →</Text>
              </Press>
            )
          ) : (
            <View style={{ flex: 1 }}>
              <Text v="bodyStrong">알림은 직접 꺼 주세요</Text>
              <Text v="caption" c={color.inkSub}>{Platform.OS === 'ios' ? '제어 센터 › 집중 모드 › 방해 금지' : '폰 설정의 방해 금지'}</Text>
            </View>
          )}
        </View>
      </Card>

    </Screen>
  );
}
