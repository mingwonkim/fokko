/** iOS 사파리 웹 확장(PRD 6-2 a). @bacons/apple-targets 가 prebuild 때 Xcode 타깃으로 붙인다. */
/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'safari',
  name: 'FokkoSafari',
  displayName: 'Fokko',
  bundleIdentifier: '.safari',
  deploymentTarget: '16.4',
};
