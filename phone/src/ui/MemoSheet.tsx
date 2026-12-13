// 딴생각 메모: 집중 중 떠오른 생각을 적고 바로 돌아간다(타이머는 그대로). 적은 메모는 끝 화면·기록 탭에 남는다.
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, TextInput, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Button, Text } from '@/ui/kit';
import { color, radius, space, type } from '@/ui/tokens';
import { addMemo } from '@/data/settings';

export function MemoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState('');
  const save = () => {
    if (!text.trim()) return;
    addMemo(text);
    setText('');
    onClose();
  };
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: color.scrim }}>
        <Pressable accessibilityLabel="닫기" onPress={onClose} style={{ flex: 1 }} />
        <View style={{ backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.gutter, paddingBottom: space.xxl, gap: space.l }}>
          <Text v="heading">딴생각 메모</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            autoFocus
            multiline
            maxLength={300}
            placeholder="떠오른 생각을 적고 다시 집중"
            placeholderTextColor={color.inkFaint}
            accessibilityLabel="딴생각 메모"
            submitBehavior="submit"
            returnKeyType="done"
            onSubmitEditing={save}
            style={{ ...type.body, color: color.ink, minHeight: 88, maxHeight: 140, padding: space.l, borderRadius: radius.s, backgroundColor: color.surfaceMuted, textAlignVertical: 'top' }}
          />
          <Button kind="dark" title="저장하고 돌아가기" icon={<Check size={18} color={color.onDark} />} disabled={!text.trim()} onPress={save} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
