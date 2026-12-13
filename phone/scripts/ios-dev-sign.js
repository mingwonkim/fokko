// APP_VARIANT=dev prebuild 뒤 실행: 앱·확장 타깃을 'Fokko Dev <이름> Development' 프로파일로 수동 서명.
// 맥 Xcode 에 Apple 계정이 없어 자동 서명이 App Group·Family Controls 프로파일을 못 받기 때문(~/.claude/references/release.md).
// 쓰는 법: node scripts/ios-dev-sign.js  (phone 폴더에서)
// 출시(App Store): prebuild(APP_VARIANT 없이) 뒤 node scripts/ios-dev-sign.js release → 'Fokko2 <이름> AppStore' 프로파일·배포 인증서
const fs = require('fs');
const xcode = require('xcode');

const release = process.argv[2] === 'release';
const app = release ? 'Fokko' : 'FokkoDev';
const f = `ios/${app}.xcodeproj/project.pbxproj`;
const NAMES = { [app]: 'app', ActivityMonitorExtension: release ? 'FocusMonitor' : 'ActivityMonitorExtension', ActivityReport: 'ActivityReport', ShieldAction: 'ShieldAction', ShieldConfiguration: 'ShieldConfiguration', FokkoSafari: 'safari', FocusActivity: release ? 'BreakActivity' : 'FocusActivity' };
const profile = (n) => (release ? `"Fokko2 ${n} AppStore"` : `"Fokko Dev ${n} Development"`);
const identity = release ? '"iPhone Distribution"' : '"Apple Development"';
const p = xcode.project(f);
p.parseSync();
const lists = p.pbxXCConfigurationList();
const cfgs = p.pbxXCBuildConfigurationSection();
for (const [k, t] of Object.entries(p.pbxNativeTargetSection())) {
  if (k.endsWith('_comment')) continue;
  const n = NAMES[t.name.replace(/"/g, '')];
  if (!n) continue;
  for (const c of lists[t.buildConfigurationList].buildConfigurations) {
    const s = cfgs[c.value].buildSettings;
    Object.assign(s, { CODE_SIGN_STYLE: 'Manual', PROVISIONING_PROFILE_SPECIFIER: profile(n), CODE_SIGN_IDENTITY: identity, '"CODE_SIGN_IDENTITY[sdk=iphoneos*]"': identity, DEVELOPMENT_TEAM: 'QZ366AK4NB' });
  }
}
fs.writeFileSync(f, p.writeSync());
console.log('수동 서명 설정 완료');
