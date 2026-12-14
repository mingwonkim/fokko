// 태그 시트: 할 일 하나의 태그 고르기(taskId) 또는 태그 관리(null — 더하기·이름 바꾸기·지우기). undefined 면 닫힘.
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, TextInput, View } from 'react-native';
import { Check, Trash2 } from 'lucide-react-native';
import { Press, Text } from '@/ui/kit';
import { color, pastel, radius, space, type } from '@/ui/tokens';
import { addTag, deleteTag, renameTag, updateTask, useSettings } from '@/data/settings';

export function TagSheet({ taskId, onClose }: { taskId: string | null | undefined; onClose: () => void }) {
  const { tags, tasks } = useSettings();
  const [draft, setDraft] = useState('');
  const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const task = taskId ? tasks.find((t) => t.id === taskId) : undefined;
  const pick = (id?: string) => { if (taskId) updateTask(taskId, { tag: id }); onClose(); };
  const add = () => { addTag(draft); setDraft(''); };
  const field = { ...type.body, color: color.ink, flex: 1, height: 48, paddingHorizontal: space.l, borderRadius: radius.s, backgroundColor: color.surfaceMuted };
  return (
    <Modal visible={taskId !== undefined} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: color.scrim }}>
        <Pressable accessibilityLabel="닫기" onPress={onClose} style={{ flex: 1 }} />
        <View style={{ backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.gutter, paddingBottom: space.xxxl, gap: space.l }}>
          <Text v="heading">{task ? '태그 고르기' : '태그'}</Text>
          <View style={{ gap: space.s }}>
            {task ? (
              <Press label="태그 없음" onPress={() => pick(undefined)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}>
                <Text v="body" style={{ flex: 1 }}>태그 없음</Text>
                {!task.tag ? <Check size={20} color={pastel.lilac.ink} /> : null}
              </Press>
            ) : null}
            {tags.map((g) =>
              edit?.id === g.id ? (
                <View key={g.id} style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
                  <TextInput value={edit.name} onChangeText={(name) => setEdit({ id: g.id, name })} autoFocus accessibilityLabel="태그 이름" onSubmitEditing={() => { renameTag(g.id, edit.name); setEdit(null); }} style={field} />
                  <Press label="이름 저장" onPress={() => { renameTag(g.id, edit.name); setEdit(null); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Check size={20} color={color.ink} /></Press>
                </View>
              ) : (
                <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: space.s }}>
                  <Press label={task ? `태그 ${g.name}` : `${g.name} 이름 바꾸기`} onPress={() => (task ? pick(g.id) : setEdit({ id: g.id, name: g.name }))} style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
                    <Text v="body" c={pastel.lilac.ink}># {g.name}</Text>
                  </Press>
                  {task?.tag === g.id ? <Check size={20} color={pastel.lilac.ink} /> : null}
                  {!task ? <Press label={`${g.name} 지우기`} onPress={() => deleteTag(g.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={18} color={color.inkSub} strokeWidth={1.75} /></Press> : null}
                </View>
              ),
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
            <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={add} returnKeyType="done" placeholder="새 태그 (예: 수학)" placeholderTextColor={color.inkSub} accessibilityLabel="새 태그 이름" style={field} />
            <Press label="태그 더하기" disabled={!draft.trim()} onPress={add} style={{ height: 48, paddingHorizontal: space.l, borderRadius: radius.s, justifyContent: 'center', backgroundColor: draft.trim() ? pastel.lilac.edge : color.surfaceMuted }}>
              <Text v="label" c={color.ink} style={{ fontWeight: '700' }}>더하기</Text>
            </Press>
          </View>
          {!task ? <Text v="caption" c={color.inkSub}>지운 태그의 지난 집중 기록은 그대로 남아요.</Text> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
