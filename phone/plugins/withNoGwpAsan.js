// Hermes 업스트림 버그(facebook/hermes#2225)로 GWP-ASan 이 SIGSEGV 를 내서 앱 전체에서 끈다.
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = (config) =>
  withAndroidManifest(config, (c) => {
    c.modResults.manifest.application[0].$['android:gwpAsanMode'] = 'never';
    return c;
  });
