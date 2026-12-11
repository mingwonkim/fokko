import type { ConfigContext, ExpoConfig } from 'expo/config';

// APP_VARIANT=dev 로 만든 시험 빌드는 패키지를 따로 쓴다.
// 출시 중인 Flutter Fokko(com.looinlabs.fokko)와 겹치면 기기의 기존 앱을 지워야 설치되기 때문.
export default ({ config }: ConfigContext): ExpoConfig => {
  const dev = process.env.APP_VARIANT === 'dev';
  const iosId = dev ? 'com.olvis.fokko.dev' : config.ios!.bundleIdentifier!;
  return {
    ...(config as ExpoConfig),
    name: dev ? 'Fokko Dev' : config.name!,
    android: { ...config.android, package: dev ? 'com.olvis.fokko.dev' : config.android?.package },
    ios: {
      ...config.ios,
      bundleIdentifier: iosId,
      ...(dev ? { appleTeamId: 'QZ366AK4NB' } : {}),
      // 사파리 확장과 함께 쓰는 App Group(확장 마지막 동작 시각 → 앱의 '연결됨' 표시)
      entitlements: { ...config.ios?.entitlements, 'com.apple.security.application-groups': [`group.${iosId}`] },
    },
    // 시험 빌드만 dev 업로드 키로 서명(Play 내부 테스트용). 출시 패키지 서명은 따로 정한다.
    plugins: [...(config.plugins ?? []), ...(dev ? ['./plugins/withDevReleaseSigning'] : [])],
  };
};
