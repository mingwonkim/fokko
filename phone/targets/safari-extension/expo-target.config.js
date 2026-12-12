/** iOS 사파리 웹 확장(PRD 6-2 a). @kingstinct/expo-apple-targets(react-native-device-activity 플러그인)가 prebuild 때 Xcode 타깃으로 붙인다. */
/** @type {import('@kingstinct/expo-apple-targets/build/config-plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'safari',
  name: 'FokkoSafari',
  displayName: 'Fokko',
  bundleIdentifier: '.safari',
  deploymentTarget: '16.4',
  // 앱과 같은 키체인 그룹: 확장이 마지막 동작 시각을 남기면 앱이 '연결됨'을 보여 준다
  entitlements: { 'keychain-access-groups': [`$(AppIdentifierPrefix)${config.ios.bundleIdentifier}`] },
});
