import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, TextInput, View } from 'react-native';
import { Check, Search } from 'lucide-react-native';
import { AppIcon, Card, Press, Text } from '@/ui/kit';
import { color, radius, space, type } from '@/ui/tokens';
import { FokkoUsage } from '../../modules/fokko-usage';

export type PickItem = { id: string; name: string; group?: string; icon?: string; glyph?: string; color?: string };

/** 폰에 깔린 실제 앱(Android). 네이티브가 없으면 fallback(시안용 가짜 목록). */
export function useInstalledApps(exclude: string[], fallback: PickItem[]): PickItem[] | null {
  const [items, setItems] = useState<PickItem[] | null>(FokkoUsage ? null : fallback);
  const key = exclude.join(',');
  useEffect(() => {
    const skip = new Set(key.split(','));
    FokkoUsage?.getLaunchableApps().then((apps) =>
      setItems(apps.filter((a) => !skip.has(a.packageName)).map((a) => ({ id: a.packageName, name: a.label, icon: a.icon }))),
    );
  }, [key]);
  return items;
}

/** 검색 + 고른 앱 먼저 + 나머지. 가짜 목록은 group 별로 묶는다. */
/** max 를 넘겨 고르려 하면 onLimit(무료 잠금 한도 → 결제 화면) */
export function AppPicker({ items, sel, onChange, max = Infinity, onLimit }: { items: PickItem[] | null; sel: string[]; onChange: (sel: string[]) => void; max?: number; onLimit?: () => void }) {
  const [q, setQ] = useState('');
  const shown = (items ?? []).filter((a) => a.name.toLowerCase().includes(q.trim().toLowerCase()));
  const grouped = shown.some((a) => a.group);
  const groups = grouped
    ? [...new Set(shown.map((a) => a.group!))].map((g) => [g, shown.filter((a) => a.group === g)] as const)
    : ([['고른 앱', shown.filter((a) => sel.includes(a.id))], ['모든 앱', shown.filter((a) => !sel.includes(a.id))]] as const);
  return (
    <View style={{ gap: space.l }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, height: 48, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1.5, borderColor: color.line, paddingHorizontal: space.l }}>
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
                <Press key={a.id} label={a.name} onPress={() => (on ? onChange(sel.filter((x) => x !== a.id)) : sel.length >= max ? onLimit?.() : onChange([...sel, a.id]))} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, height: 58, borderBottomWidth: i < list.length - 1 ? 1 : 0, borderBottomColor: color.hair }}>
                  {a.icon ? <Image source={{ uri: `data:image/png;base64,${a.icon}` }} style={{ width: 36, height: 36 }} /> : <AppIcon glyph={a.glyph ?? a.name[0]} bg={a.color ?? color.inkFaint} />}
                  <Text v="bodyStrong" style={{ flex: 1 }}>{a.name}</Text>
                  <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.good : 'transparent', borderWidth: on ? 0 : 2, borderColor: color.line }}>
                    {on ? <Check size={16} color={color.bg} strokeWidth={3} /> : null}
                  </View>
                </Press>
              );
            })}
          </Card>
        </View>
      ))}
    </View>
  );
}

/** 고른 앱 이름표(저장용) */
export const namesOf = (items: PickItem[] | null, sel: string[]) => Object.fromEntries((items ?? []).filter((a) => sel.includes(a.id)).map((a) => [a.id, a.name]));
