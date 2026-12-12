const getAppGroupFromExpoConfig = require("react-native-device-activity/config-plugin/getAppGroupFromExpoConfig");

/**
 * 앱별 사용 시간 보고서 (DeviceActivityReport 확장).
 * expo-apple-targets 에 report 종류가 없어 ExtensionKit 종류(app-intent)를 빌리고,
 * Info.plist 의 확장 지점을 com.apple.deviceactivityui.report-extension 으로 둔다(이 폴더의 Info.plist 가 우선).
 * 보고서 확장은 ExtensionKit 이어야 App Store 업로드가 된다(NSExtension 으로 만들면 91179 거절).
 * @type {import('@kingstinct/expo-apple-targets/build/config-plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: "app-intent", // ExtensionKit + Extensions 폴더에 넣기. 이 앱에 없는 종류여야 기존 확장을 덮어쓰지 않는다
  name: "ActivityReport",
  bundleIdentifier: ".ActivityReport",
  frameworks: ["SwiftUI", "DeviceActivity", "ManagedSettings", "FamilyControls"],
  entitlements: {
    "com.apple.developer.family-controls": true,
    "com.apple.security.application-groups": [getAppGroupFromExpoConfig(config)],
  },
});
