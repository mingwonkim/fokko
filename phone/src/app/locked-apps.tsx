import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { iosScreenTime } from '@/data/screentime';
import { View } from 'react-native';
import { Button, Screen, Text, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/tokens';
import { lockedApps } from '@/data/fake';
import { ESSENTIAL, updateSettings, useSettings } from '@/data/settings';
import { AppPicker, namesOf, useInstalledApps } from '@/ui/AppPicker';
import { FREE_LOCKED_APPS, lockLimit } from '@/domain/plus';
import { openPaywall } from '@/data/plus';

const fakeItems = lockedApps.map((a) => ({ id: a.id, name: a.name, glyph: a.glyph, color: a.color }));

/** iOS 는 시스템 고르기 화면으로 */
export default function LockedAppsRoute() {
  return iosScreenTime ? <Redirect href={{ pathname: '/ios-pick', params: { id: 'locked' } }} /> : <LockedApps />;
}

function LockedApps() {
  const { locked, lockedNames, study, plus } = useSettings();
  const max = lockLimit(plus);
  const [sel, setSel] = useState<string[]>(locked.slice(0, max)); // 무료는 앞 2개만 실제로 잠긴다
  const items = useInstalledApps([...study, ...ESSENTIAL], fakeItems); // 공부 앱·필수 앱(전화·설정 등)은 잠글 앱 후보에서 뺀다
  const save = () => {
    updateSettings({ locked: sel, lockedNames: { ...lockedNames, ...namesOf(items, sel) } });
    router.back();
  };
  return (
    <View style={{ flex: 1 }}>
      <Screen bottomInset={140}>
        <TopBar onBack={() => router.back()} />
        <View style={{ gap: space.s }}>
          <Text v="title">잠글 앱 고르기</Text>
          <Text v="body" c={color.inkSub}>하루 한계를 넘거나 잠금 시간·집중 중이면 이 앱들이 잠겨요.{plus ? '' : ` 무료는 ${FREE_LOCKED_APPS}개까지, 플러스는 무제한이에요.`}</Text>
        </View>
        <AppPicker items={items} sel={sel} onChange={setSel} max={max} onLimit={() => openPaywall('unlimitedLocks')} />
      </Screen>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.gutter, paddingTop: space.m, paddingBottom: 32, backgroundColor: color.bg }}>
        <Button kind="dark" title={`${sel.length}개 잠그기`} onPress={save} />
      </View>
    </View>
  );
}
