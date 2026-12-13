import type { ConfigContext, ExpoConfig } from 'expo/config';

// APP_VARIANT=dev 로 만든 시험 빌드는 패키지를 따로 쓴다.
// 출시 중인 Flutter Fokko(com.looinlabs.fokko)와 겹치면 기기의 기존 앱을 지워야 설치되기 때문.
export default ({ config }: ConfigContext): ExpoConfig => {
  const dev = process.env.APP_VARIANT === 'dev';
  const iosId = dev ? 'com.olvis.fokko.dev' : config.ios!.bundleIdentifier!;
  // 스크린 타임 확장(감시·잠금 화면·버튼·보고서)과 앱이 설정을 나누는 곳. 출시 번들은 Flutter 때 쓰던 그룹 그대로.
  const appGroup = dev ? 'group.com.olvis.fokko.dev' : 'group.com.looinlabs.focusone';
  return {
    ...(config as ExpoConfig),
    name: dev ? 'Fokko Dev' : config.name!,
    android: { ...config.android, package: dev ? 'com.olvis.fokko.dev' : config.android?.package },
    ios: {
      ...config.ios,
      bundleIdentifier: iosId,
      ...(dev ? { appleTeamId: 'QZ366AK4NB' } : {}),
      // 사파리 확장과 함께 쓰는 키체인 그룹(확장 마지막 동작 시각 → 앱의 '연결됨' 표시).
      // App Group 은 개발자 사이트 등록이 필요해 팀 기본 프로필로도 되는 키체인 공유를 쓴다.
      entitlements: { ...config.ios?.entitlements, 'keychain-access-groups': [`$(AppIdentifierPrefix)${iosId}`] },
    },
    // 출시 빌드는 기존 Flutter Fokko 업로드 키(focusone)로, 시험 빌드는 dev 업로드 키로 서명.
    // react-native-device-activity 가 targets/ 의 확장을 모두 붙인다(사파리 확장 포함, @kingstinct/expo-apple-targets).
    plugins: [
      ...(config.plugins ?? []),
      // targets/ 는 저장소에 있는 것을 쓴다(라이브러리가 prebuild 마다 자기 원본으로 덮어써 감시 확장 출시 번들 설정이 지워짐)
      ['react-native-device-activity', { appleTeamId: 'QZ366AK4NB', appGroup, copyToTargetFolder: false }],
      './plugins/withAppIntent',
      './plugins/withNoGwpAsan',
      ...(dev ? [] : ['./plugins/withNoPush']),
      ['./plugins/withReleaseSigning', { keyDir: dev ? 'fokko-dev' : 'focusone' }],
    ],
  };
};
