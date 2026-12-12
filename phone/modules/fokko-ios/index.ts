import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

/** iOS 전용: 오늘 앱별 사용 시간 보고서(ActivityReport 확장이 그린다). reloadKey 를 바꾸면 다시 요청. */
export const UsageReport = requireNativeView<ViewProps & { reloadKey?: number }>('FokkoIos');
