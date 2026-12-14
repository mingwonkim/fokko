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

/** 집중하는 동안에도 열어 둘 앱. iOS 는 시스템 고르기 화면으로 */
export default function FocusAllowRoute() {
  return iosScreenTime ? <Redirect href={{ pathname: '/ios-pick', params: { id: 'focusAllow' } }} /> : <FocusAllow />;
}

function FocusAllow() {
  const { focusAllow, focusAllowNames, study } = useSettings();
  const [sel, setSel] = useState<string[]>(focusAllow);
  const items = useInstalledApps(study, fakeItems); // 공부 앱은 원래 열려 있으니 뺀다
  const save = () => {
    updateSettings({ focusAllow: sel, focusAllowNames: { ...focusAllowNames, ...namesOf(items, sel) } });
    router.back();
  };
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomInset={140}>
        <TopBar onBack={() => router.back()} />
        <View style={{ gap: space.s }}>
          <Text v="title">집중 중에도 열어 둘 앱</Text>
          <Text v="body" c={color.inkSub}>집중하는 동안엔 대부분의 앱이 잠겨요. 여기서 고른 앱과 공부 앱만 열려요.</Text>
        </View>
        <AppPicker items={items} sel={sel} onChange={setSel} />
        <Text v="caption" c={color.inkFaint}>전화·문자 같은 기본 앱은 고르지 않아도 그대로 쓸 수 있어요.</Text>
      </Screen>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.gutter, paddingTop: space.m, paddingBottom: 32, backgroundColor: color.bg }}>
        <Button kind="dark" title={`${sel.length}개 선택 완료`} onPress={save} />
      </View>
    </View>
  );
}
