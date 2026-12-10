import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, EyeOff, ShieldCheck, Smartphone } from 'lucide-react-native';
import { Bar, Button, Card, Chip, IconButton, Press, Text } from '@/ui/kit';
import { color, radius, space, stateTint } from '@/ui/tokens';
import { Mascot } from '@/mascot/Mascot';
import { formatMinutes, LIMIT_LADDER, recommendLimit } from '@/domain/rules';

const STEPS = 7;
const ANSWERS = [120, 180, 240, 300, 360, 480];

export default function Onboarding() {
  const params = useLocalSearchParams<{ step?: string }>();
  const [step, setStep] = useState(Number(params.step ?? 1));
  const [answer, setAnswer] = useState(240);
  const next = () => (step < STEPS ? setStep(step + 1) : router.replace('/'));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: step === 1 ? stateTint.clear : color.bg, paddingHorizontal: space.gutter }}>
      {step > 1 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 52 }}>
          <IconButton label="뒤로" onPress={() => setStep(step - 1)}><ChevronLeft size={22} color={color.ink} /></IconButton>
          <View style={{ flex: 1 }}><Bar ratio={(step - 1) / (STEPS - 1)} h={6} fill={color.ink} /></View>
          {step >= 6 ? <Press onPress={next} label="건너뛰기"><Text v="label" c={color.inkSub}>건너뛰기</Text></Press> : <View style={{ width: 44 }} />}
        </View>
      ) : null}

      <View style={{ flex: 1, paddingTop: space.xxl, gap: space.xl }}>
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
        {step === 4 && (
          <>
            <Text v="title">화면 시간을 보려면{'\n'}권한이 필요해요</Text>
            <Card style={{ gap: space.l }}>
              {[
                [Smartphone, '사용 정보 접근', '앱별로 얼마나 썼는지 세요'],
                [ShieldCheck, '접근성', '잠긴 앱이 열리면 Fokko가 앞에 나와요'],
                [EyeOff, '화면 내용은 안 읽어요', '쇼츠·웹툰 감지를 켜기 전까지는 앱 이름만 봐요'],
              ].map(([Icon, t, s]) => {
                const I = Icon as typeof Smartphone;
                return (
                  <View key={t as string} style={{ flexDirection: 'row', gap: space.m }}>
                    <I size={22} color={color.accent} />
                    <View style={{ flex: 1, gap: 2 }}><Text v="bodyStrong">{t as string}</Text><Text v="label" c={color.inkSub}>{s as string}</Text></View>
                  </View>
                );
              })}
            </Card>
            <Text v="caption" c={color.inkFaint}>기록은 이 폰 안에만 있어요. 서버로 보내지 않아요.</Text>
          </>
        )}
        {step === 5 && (
          <>
            <Text v="title">설정 화면에서{'\n'}Fokko를 켜 주세요</Text>
            <Card style={{ gap: space.m }}>
              <Text v="label" c={color.inkSub}>설정 › 접근성 › 설치된 앱</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: color.surfaceMuted, borderRadius: radius.m, padding: space.l }}>
                <Text v="bodyStrong">Fokko</Text>
                <View style={{ width: 48, height: 28, borderRadius: 14, backgroundColor: color.accent, padding: 3, alignItems: 'flex-end' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' }} /></View>
              </View>
            </Card>
            <Text v="caption" c={color.inkFaint}>{"iPhone은 이 단계 대신 '측정할 앱: 모든 앱'을 골라요."}</Text>
          </>
        )}
        {step === 6 && (
          <>
            <Text v="title">자꾸 손이 가는 앱을{'\n'}골라요</Text>
            <Text v="body" c={color.inkSub}>한계를 넘거나 잠금 시간이 되면 이 앱들이 잠겨요.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {['유튜브', '인스타그램', '틱톡', '네이버웹툰', 'X', '게임'].map((a, i) => <Chip key={a} text={a} tone={i < 4 ? 'dark' : 'muted'} />)}
            </View>
          </>
        )}
        {step === 7 && (
          <>
            <Text v="title">공부할 때 쓰는 앱은{'\n'}빼 둘게요</Text>
            <Text v="body" c={color.inkSub}>사전·인강 앱은 시간도 안 세고 잠그지도 않아요.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {['네이버 사전', 'EBSi', '메가스터디', '파파고', '굿노트'].map((a, i) => <Chip key={a} text={a} tone={i < 3 ? 'good' : 'muted'} />)}
            </View>
          </>
        )}
      </View>
      <View style={{ paddingBottom: space.xl, gap: space.s }}>
        <Button kind="dark" title={step === 1 ? '시작하기' : step === 4 ? '권한 허용하러 가기' : step === STEPS ? '다 됐어요' : '다음'} onPress={next} />
      </View>
    </SafeAreaView>
  );
}
