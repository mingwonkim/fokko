import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { iosScreenTime } from '@/data/screentime';
import { View } from 'react-native';
import { Button, Screen, Text, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { allApps } from '@/data/fake';
import { updateSettings, useSettings } from '@/data/settings';
import { AppPicker, namesOf, useInstalledApps } from '@/ui/AppPicker';

const fakeItems = allApps.map((a) => ({ id: a.id, name: a.name, group: a.group, glyph: a.glyph, color: a.color }));

/** iOS 는 시스템 고르기 화면으로 */
export default function StudyAppsRoute() {
  return iosScreenTime ? <Redirect href={{ pathname: '/ios-pick', params: { id: 'study' } }} /> : <StudyApps />;
}

function StudyApps() {
  const { study, studyNames, locked } = useSettings();
  const [sel, setSel] = useState<string[]>(study);
  const items = useInstalledApps(locked, fakeItems); // 잠글 앱은 공부 앱 후보에서 뺀다
  const save = () => {
    updateSettings({ study: sel, studyNames: { ...studyNames, ...namesOf(items, sel) } });
    router.back();
  };
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomInset={140}>
        <TopBar onBack={() => router.back()} />
        <View style={{ gap: space.s }}>
          <Text v="title">공부 앱 고르기</Text>
          <Text v="body" c={color.inkSub}>고른 앱은 Fokko 하루 한계 계산에서 빠지고, 잠금 시간에도 열려요.</Text>
        </View>
        <AppPicker items={items} sel={sel} onChange={setSel} />
        <Text v="caption" c={color.inkFaint}>유튜브처럼 공부와 놀이가 섞인 앱은 넣지 않는 걸 권해요. 잠글 앱은 여기 안 보여요.</Text>
      </Screen>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.gutter, paddingTop: space.m, paddingBottom: 32, backgroundColor: color.bg }}>
        <Button kind="dark" title={`${sel.length}개 선택 완료`} onPress={save} />
      </View>
    </View>
  );
}
