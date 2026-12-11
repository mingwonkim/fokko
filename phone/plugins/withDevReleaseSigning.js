// 시험 빌드(APP_VARIANT=dev, com.olvis.fokko.dev) 서명: ~/.config/fokko-dev/key.properties 가 있으면 release 를 dev 업로드 키로 서명(없으면 debug 키).
// 키는 저장소 밖에 둔다 — ~/.claude/references/release.md
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING = `
        release {
            def keyProps = new Properties()
            def keyFile = new File(System.getProperty('user.home'), '.config/fokko-dev/key.properties')
            if (keyFile.exists()) {
                keyFile.withInputStream { keyProps.load(it) }
                storeFile file(keyProps['storeFile'])
                storePassword keyProps['storePassword']
                keyAlias keyProps['keyAlias']
                keyPassword keyProps['keyPassword']
            }
        }`;

module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    let g = c.modResults.contents;
    if (!g.includes(".config/fokko-dev/key.properties")) {
      g = g.replace(/signingConfigs \{\n(\s+debug \{[\s\S]*?\n\s+\})/, (m) => m + SIGNING);
      g = g.replace(
        /(release \{\n\s+\/\/ Caution![\s\S]*?)signingConfig signingConfigs\.debug/,
        "$1signingConfig new File(System.getProperty('user.home'), '.config/fokko-dev/key.properties').exists() ? signingConfigs.release : signingConfigs.debug"
      );
    }
    c.modResults.contents = g;
    return c;
  });
