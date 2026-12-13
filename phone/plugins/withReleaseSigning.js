// release 서명: ~/.config/<keyDir>/key.properties 가 있으면 그 업로드 키로, 없으면 debug 키(조용히 바뀌니 keytool -printcert 로 확인).
// 출시(com.looinlabs.fokko) = focusone 키(기존 Flutter Fokko 와 같은 키여야 업데이트로 올라간다), 시험(APP_VARIANT=dev) = fokko-dev 키.
// 키는 저장소 밖에 둔다 — ~/.claude/references/release.md
const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = (config, { keyDir }) =>
  withAppBuildGradle(config, (c) => {
    const keyPath = `.config/${keyDir}/key.properties`;
    const keyFile = `new File(System.getProperty('user.home'), '${keyPath}')`;
    let g = c.modResults.contents;
    if (!g.includes(keyPath)) {
      g = g.replace(
        /signingConfigs \{\n(\s+debug \{[\s\S]*?\n\s+\})/,
        (m) => `${m}
        release {
            def keyProps = new Properties()
            def keyFile = ${keyFile}
            if (keyFile.exists()) {
                keyFile.withInputStream { keyProps.load(it) }
                storeFile file(keyProps['storeFile'])
                storePassword keyProps['storePassword']
                keyAlias keyProps['keyAlias']
                keyPassword keyProps['keyPassword']
            }
        }`
      );
      g = g.replace(
        /(release \{\n\s+\/\/ Caution![\s\S]*?)signingConfig signingConfigs\.debug/,
        `$1signingConfig ${keyFile}.exists() ? signingConfigs.release : signingConfigs.debug`
      );
    }
    c.modResults.contents = g;
    return c;
  });
