// 할 일(옛 Fokko 할 일 탭): 태그별 묶음 · 체크 · 바로 집중 · 끝낸 일 접기 · 딴생각 메모함(할 일로 올리기/버리기).
import { useState } from 'react';
import { router } from 'expo-router';
import { TextInput, View } from 'react-native';
import { Check, ChevronDown, ChevronRight, Play, Plus, Tag as TagIcon, X } from 'lucide-react-native';
import { Card, Press, Screen, Text, TopBar } from '@/ui/kit';
import { color, pastel, radius, space, type } from '@/ui/tokens';
import { addTask, deleteMemo, deleteTask, pickTask, promoteMemo, toggleTask, useSettings, type Task } from '@/data/settings';
import { TagSheet } from '@/ui/TagSheet';
import { Mascot } from '@/mascot/Mascot';

// grouped: 태그 묶음 안이면 묶음 제목이 이미 태그라 줄을 빼고 아이콘만 둔다
function TaskRow({ t, tagName, onTag, last, grouped }: { t: Task; tagName?: string; onTag: () => void; last: boolean; grouped?: boolean }) {
  const done = !!t.doneAt;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64, borderBottomWidth: last ? 0 : 1, borderBottomColor: color.hair }}>
      <Press label={done ? `${t.title} 다시 할 일로` : `${t.title} 끝냄`} onPress={() => toggleTask(t.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? pastel.mint.strong : 'transparent', borderWidth: done ? 0 : 2, borderColor: color.calmEdge }}>
          {done ? <Check size={16} color={color.onDark} strokeWidth={3} /> : null}
        </View>
      </Press>
      <View style={{ flex: 1, gap: 2 }}>
        <Text v="body" lines={2} c={done ? color.inkSub : color.ink} style={done ? { textDecorationLine: 'line-through' } : undefined}>{t.title}</Text>
        {grouped && tagName ? null : (
          <Press label={`${t.title} 태그 바꾸기`} onPress={onTag} style={{ alignSelf: 'flex-start' }}>
            <Text v="caption" c={tagName ? pastel.lilac.ink : color.inkSub}>{tagName ? `# ${tagName}` : '+ 태그'}</Text>
          </Press>
        )}
      </View>
      {grouped && tagName ? (
        <Press label={`${t.title} 태그 바꾸기`} onPress={onTag} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><TagIcon size={18} color={color.inkSub} strokeWidth={1.75} /></Press>
      ) : null}
      {done ? (
        <Press label={`${t.title} 지우기`} onPress={() => deleteTask(t.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><X size={18} color={color.inkSub} /></Press>
      ) : (
        <Press label={`${t.title} 바로 집중`} onPress={() => { pickTask(t.id); router.push('/focus-start'); }} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accentSoft }}>
          <Play size={16} color={color.onAccent} fill={color.onAccent} />
        </Press>
      )}
    </View>
  );
}

export default function Tasks() {
  const { tasks, tags, memos } = useSettings();
  const [draft, setDraft] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [tagFor, setTagFor] = useState<string | null | undefined>(undefined); // undefined = 닫힘, null = 태그 관리, id = 그 할 일의 태그 고르기
  const name = (id?: string) => tags.find((g) => g.id === id)?.name;
  const open = tasks.filter((t) => !t.doneAt);
  const done = tasks.filter((t) => t.doneAt).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
  const groups = [...tags.map((g) => ({ id: g.id as string | undefined, title: g.name })), { id: undefined, title: tags.length ? '태그 없음' : '' }]
    .map((g) => ({ ...g, items: open.filter((t) => (g.id ? t.tag === g.id : !name(t.tag))) }))
    .filter((g) => g.items.length);
  const add = () => { addTask(draft); setDraft(''); };

  return (
    <Screen bottomInset={60}>
      <TopBar title="할 일" onBack={() => router.back()} right={
        <Press label="태그 관리" onPress={() => setTagFor(null)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><TagIcon size={20} color={color.ink} strokeWidth={1.75} /></Press>
      } />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, height: 56, paddingLeft: space.l, paddingRight: space.xs, borderRadius: radius.s, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, borderBottomWidth: 1, borderBottomColor: color.edge }}>
        <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={add} returnKeyType="done" placeholder="할 일 하나 더하기" placeholderTextColor={color.inkSub} accessibilityLabel="할 일 더하기" style={{ flex: 1, ...type.body, color: color.ink }} />
        <Press label="더하기" disabled={!draft.trim()} onPress={add} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: draft.trim() ? pastel.blush.strong : pastel.blush.mid }}>
          <Plus size={20} color={draft.trim() ? color.onAccent : color.ink} />
        </Press>
      </View>

      {groups.length === 0 ? (
        <View style={{ alignItems: 'center', gap: space.m, paddingTop: space.xl }}>
          <Mascot mood="ask" size={140} />
          <Text v="body" c={color.inkSub} center>할 일을 적어 두면 집중 준비에서 바로 고를 수 있어요.</Text>
        </View>
      ) : groups.map((g, gi) => (
        // v5: 묶음 칸 없이 팻말 제목 + 평평한 줄
        <View key={g.id ?? 'none'} style={{ gap: space.xs }}>
          {g.title ? <Text v="caption" c={color.inkSub}>{g.title}</Text> : null}
          <View>
            {g.items.map((t, i) => <TaskRow key={t.id} t={t} tagName={name(t.tag)} onTag={() => setTagFor(t.id)} last={i === g.items.length - 1} grouped />)}
          </View>
        </View>
      ))}

      {done.length ? (
        <View style={{ gap: space.m }}>
          <Press label={`끝낸 일 ${done.length}개 ${showDone ? '접기' : '펴기'}`} onPress={() => setShowDone(!showDone)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, height: 44 }}>
            {showDone ? <ChevronDown size={18} color={color.inkSub} /> : <ChevronRight size={18} color={color.inkSub} />}
            <Text v="caption" c={color.inkSub} style={{ fontWeight: '700' }}>끝낸 일 {done.length}</Text>
          </Press>
          {showDone ? (
            <Card style={{ paddingVertical: space.xs, paddingHorizontal: space.m }}>
              {done.slice(0, 50).map((t, i, a) => <TaskRow key={t.id} t={t} tagName={name(t.tag)} onTag={() => setTagFor(t.id)} last={i === a.length - 1} />)}
            </Card>
          ) : null}
        </View>
      ) : null}

      {memos.length ? (
        <View style={{ gap: space.m }}>
          <Text v="caption" c={color.inkSub} style={{ fontWeight: '700' }}>딴생각 메모 {memos.length}</Text>
          <View style={{ backgroundColor: color.paper, borderWidth: 1, borderColor: color.noteLine, borderRadius: 8, paddingVertical: space.xs, paddingHorizontal: space.l, marginTop: space.s }}>
            {[...memos].reverse().map((m, i, a) => (
              <View key={m.at} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 60, paddingVertical: space.s, borderBottomWidth: i === a.length - 1 ? 0 : 1, borderBottomColor: color.hair }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text v="body">{m.text}</Text>
                  {m.task ? <Text v="caption" c={color.inkSub}>{m.task} 하다가</Text> : null}
                </View>
                <Press label={`할 일로 올리기: ${m.text}`} onPress={() => promoteMemo(m.at)} style={{ height: 36, paddingHorizontal: space.m, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: color.surface }}>
                  <Text v="caption" c={pastel.lilac.ink} style={{ fontWeight: '700' }}>할 일로</Text>
                </Press>
                <Press label={`메모 버리기: ${m.text}`} onPress={() => deleteMemo(m.at)} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <X size={18} color={color.inkSub} />
                </Press>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      <TagSheet taskId={tagFor} onClose={() => setTagFor(undefined)} />
    </Screen>
  );
}
