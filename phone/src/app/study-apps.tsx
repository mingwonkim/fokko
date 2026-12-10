import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Check, Search } from 'lucide-react-native';
import { AppIcon, Button, Card, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/tokens';
import { allApps, studyAppIds } from '@/data/fake';

export default function StudyApps() {
  const [sel, setSel] = useState<string[]>(studyAppIds);
  const groups = [...new Set(allApps.map((a) => a.group!))];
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
          <Text v="body" c={color.inkFaint}>앱 이름 찾기</Text>
        </View>
        {groups.map((g) => (
          <View key={g} style={{ gap: space.s }}>
            <Text v="label" c={color.inkSub}>{g}</Text>
            <Card style={{ paddingVertical: space.xs, paddingHorizontal: space.l }}>
              {allApps.filter((a) => a.group === g).map((a, i, arr) => {
                const on = sel.includes(a.id);
                return (
                  <Press key={a.id} label={a.name} onPress={() => setSel(on ? sel.filter((x) => x !== a.id) : [...sel, a.id])} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 58, borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: color.line }}>
                    <AppIcon glyph={a.glyph} bg={a.color} />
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
        <Text v="caption" c={color.inkFaint}>유튜브처럼 공부와 놀이가 섞인 앱은 넣지 않는 걸 권해요. 넣어도 막지는 않아요.</Text>
      </Screen>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.gutter, paddingTop: space.m, paddingBottom: 32, backgroundColor: color.bg }}>
        <Button kind="dark" title={`${sel.length}개 선택 완료`} onPress={() => router.back()} />
      </View>
    </View>
  );
}
