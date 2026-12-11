// 앱 정보: 의료기기 아님 고지(evidence-review 14절) + 기능마다 아이디어를 얻은 연구.
import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import { Card, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import Constants from 'expo-constants';

const SOURCES: { feature: string; line: string; cite: string; url: string }[] = [
  { feature: '잠 지키기', line: '자기 전 폰 사용은 잠이 모자란 것과 관련이 있었어요(관찰 연구).', cite: 'Carter 외, JAMA Pediatrics 2016', url: 'https://doi.org/10.1001/jamapediatrics.2016.2341' },
  { feature: '첫 걸음 카드', line: '“~하면 ~한다”처럼 구체적으로 정한 계획이 실천을 도왔어요.', cite: 'Gollwitzer & Sheeran 2006', url: 'https://doi.org/10.1016/S0065-2601(06)38002-1' },
  { feature: '시동 걸기', line: '짧은 운동 직후 과제 수행을 살핀 연구들에서 아이디어를 얻었어요.', cite: 'Verburgh 외, Br J Sports Med 2014', url: 'https://pubmed.ncbi.nlm.nih.gov/23467962/' },
  { feature: '알림 보류', line: '알림을 켠 주에 산만함을 더 많이 느꼈다는 실험이 있었어요.', cite: 'Kushlev 외, CHI 2016', url: 'https://www.interruptions.net/literature/Kushlev-CHI16.pdf' },
];

export default function About() {
  return (
    <Screen bottomInset={40}>
      <TopBar title="앱 정보" onBack={() => router.back()} />
      <Card tone="accent" style={{ gap: space.s }}>
        <Text v="bodyStrong">Fokko는 의료기기가 아니에요</Text>
        <Text v="label" c={color.inkSub}>ADHD를 비롯한 어떤 질환도 진단·치료·예방하지 않아요. 공부 습관과 폰 사용을 스스로 돌아보는 도구예요. 건강이 걱정되면 의사 등 전문가와 상담하세요.</Text>
      </Card>
      <View style={{ gap: space.m }}>
        <Text v="heading">아이디어를 얻은 연구</Text>
        {SOURCES.map((s) => (
          <Press key={s.feature} label={s.cite} onPress={() => Linking.openURL(s.url)}>
            <Card style={{ gap: 4 }}>
              <Text v="bodyStrong">{s.feature}</Text>
              <Text v="label" c={color.inkSub}>{s.line}</Text>
              <Text v="caption" c={color.accentInk}>{s.cite} →</Text>
            </Card>
          </Press>
        ))}
        <Text v="caption" c={color.inkFaint}>연구 결과는 사람마다 다르게 나타날 수 있고, 이 앱을 쓴다고 같은 결과를 약속하지 않아요.</Text>
      </View>
      <Text v="caption" c={color.inkFaint} center>버전 {Constants.expoConfig?.version ?? '-'}</Text>
    </Screen>
  );
}
