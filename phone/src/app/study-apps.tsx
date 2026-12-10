import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Image, TextInput, View } from 'react-native';
import { Check, Search } from 'lucide-react-native';
import { AppIcon, Button, Card, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space, type } from '@/ui/tokens';
import { allApps } from '@/data/fake';
import { updateSettings, useSettings } from '@/data/settings';
import { FokkoUsage } from '../../modules/fokko-usage';

type Item = { id: string; name: string; group: string; icon?: string; glyph?: string; color?: string };
const fakeItems: Item[] = allApps.map((a) => ({ id: a.id, name: a.name, group: a.group!, glyph: a.glyph, color: a.color }));

export default function StudyApps() {
  const { study, studyNames, locked } = useSettings();
  const [sel, setSel] = useState<string[]>(study);
  const [q, setQ] = useState('');
  // 안드로이드: 폰에 깔린 실제 앱(잠글 앱은 빼고). 없으면 시안용 가짜 목록.
  const [items, setItems] = useState<Item[] | null>(FokkoUsage ? null : fakeItems);
  useEffect(() => {
    FokkoUsage?.getLaunchableApps().then((apps) =>
      setItems(apps.filter((a) => !locked.includes(a.packageName)).map((a) => ({ id: a.packageName, name: a.label, group: '', icon: a.icon }))),
    );
  }, [locked]);
  const shown = (items ?? []).filter((a) => a.name.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = FokkoUsage
    ? [['고른 앱', shown.filter((a) => sel.includes(a.id))], ['모든 앱', shown.filter((a) => !sel.includes(a.id))]] as const
    : [...new Set(shown.map((a) => a.group))].map((g) => [g, shown.filter((a) => a.group === g)] as const);
  const save = () => {
    const names = Object.fromEntries((items ?? []).filter((a) => sel.includes(a.id)).map((a) => [a.id, a.name]));
    updateSettings({ study: sel, studyNames: { ...studyNames, ...names } });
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, height: 46, borderRadius: radius.pill, backgroundColor: color.surface, paddingHorizontal: space.l }}>
          <Search size={18} color={color.inkFaint} />
          <TextInput value={q} onChangeText={setQ} placeholder="앱 이름 찾기" placeholderTextColor={color.inkFaint} style={{ flex: 1, ...type.body, color: color.ink }} />
        </View>
        {items == null ? <ActivityIndicator color={color.inkSub} /> : null}
        {groups.filter(([, list]) => list.length).map(([g, list]) => (
          <View key={g} style={{ gap: space.s }}>
            <Text v="label" c={color.inkSub}>{g}</Text>
            <Card style={{ paddingVertical: space.xs, paddingHorizontal: space.l }}>
              {list.map((a, i) => {
                const on = sel.includes(a.id);
                return (
                  <Press key={a.id} label={a.name} onPress={() => setSel(on ? sel.filter((x) => x !== a.id) : [...sel, a.id])} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 58, borderBottomWidth: i < list.length - 1 ? 1 : 0, borderBottomColor: color.line }}>
                    {a.icon ? <Image source={{ uri: `data:image/png;base64,${a.icon}` }} style={{ width: 36, height: 36 }} /> : <AppIcon glyph={a.glyph!} bg={a.color!} />}
                    <Text v="bodyStrong" style={{ flex: 1 }}>{a.name}</Text>
                    <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.good : 'transparent', borderWidth: on ? 0 : 2, borderColor: color.line }}>
                      {on ? <Check size={16} color="#fff" strokeWidth={3} /> : null}
                    </View>
                  </Press>
                );
              })}
            </Card>
          </View>
        ))}
        <Text v="caption" c={color.inkFaint}>유튜브처럼 공부와 놀이가 섞인 앱은 넣지 않는 걸 권해요. 잠글 앱은 여기 안 보여요.</Text>
      </Screen>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.gutter, paddingTop: space.m, paddingBottom: 32, backgroundColor: color.bg }}>
        <Button kind="dark" title={`${sel.length}개 선택 완료`} onPress={save} />
      </View>
    </View>
  );
}
