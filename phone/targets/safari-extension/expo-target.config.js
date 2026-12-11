/** iOS 사파리 웹 확장(PRD 6-2 a). @bacons/apple-targets 가 prebuild 때 Xcode 타깃으로 붙인다. */
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'safari',
  name: 'FokkoSafari',
  displayName: 'Fokko',
  bundleIdentifier: '.safari',
  deploymentTarget: '16.4',
  // 앱과 같은 App Group: 확장이 마지막 동작 시각을 남기면 앱이 '연결됨'을 보여 준다
  entitlements: { 'com.apple.security.application-groups': [`group.${config.ios.bundleIdentifier}`] },
});
