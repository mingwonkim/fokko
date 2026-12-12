import { DeviceActivitySelectionViewPersisted } from 'react-native-device-activity';
import { getSettings, syncIosLocks, updateSettings } from '@/data/settings';
import type { SelId } from '@/data/screentime';

/** iOS 시스템 앱 고르기 화면(앱 이름·아이콘은 시스템이 그린다). 고른 개수만 저장하고 감시를 다시 건다. */
export function IosPicker({ id }: { id: SelId }) {
  return (
    <DeviceActivitySelectionViewPersisted
      style={{ flex: 1 }}
      familyActivitySelectionId={id}
      includeEntireCategory={id === 'study'} // 예외 목록은 카테고리를 통째로 넣어야 적용된다
      onSelectionChange={(e) => {
        const m = e.nativeEvent;
        updateSettings({ iosPicked: { ...getSettings().iosPicked, [id]: m.applicationCount + m.categoryCount + m.webDomainCount } });
        syncIosLocks(true);
      }}
    />
  );
}
