/**
 * 집중 남은 시간 Live Activity(잠금 화면 + 다이나믹 아일랜드).
 * 출시 번들은 Flutter 때 만든 남은 시간 확장 번들(.BreakActivity)을 그대로 쓴다.
 * @type {import('@kingstinct/expo-apple-targets/build/config-plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: 'widget',
  name: 'FocusActivity',
  bundleIdentifier: config.ios?.bundleIdentifier === 'com.looinlabs.focusone' ? '.BreakActivity' : '.FocusActivity',
  deploymentTarget: '16.4',
  frameworks: ['SwiftUI', 'WidgetKit', 'ActivityKit'],
});
