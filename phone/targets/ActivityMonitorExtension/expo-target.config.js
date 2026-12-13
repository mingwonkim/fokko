const {
  createConfig,
} = require("react-native-device-activity/config-plugin/createExpoTargetConfig");

const base = createConfig("device-activity-monitor");

// 출시본(com.looinlabs.focusone)은 Flutter 때 만든 감시 확장 번들(.FocusMonitor)을 그대로 쓴다 — Family Controls 배포 권한이 이미 붙어 있다.
module.exports = (config) => ({
  ...base(config),
  ...(config.ios?.bundleIdentifier === "com.looinlabs.focusone" ? { bundleIdentifier: ".FocusMonitor" } : {}),
});
