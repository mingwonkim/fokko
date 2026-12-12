// 단축어 동작(App Intent)은 앱 본체 타깃에 있어야 단축어 앱이 찾는다 → prebuild 때 Swift 파일을 복사해 본체에 붙인다.
const fs = require('fs');
const path = require('path');
const { IOSConfig, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

const FILE = 'FokkoIntents.swift';

module.exports = (config) => {
  config = withDangerousMod(config, ['ios', (c) => {
    const dest = path.join(c.modRequest.platformProjectRoot, c.modRequest.projectName, FILE);
    fs.copyFileSync(path.join(__dirname, 'ios', FILE), dest);
    return c;
  }]);
  return withXcodeProject(config, (c) => {
    const name = c.modRequest.projectName;
    if (!c.modResults.hasFile(`${name}/${FILE}`)) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath: `${name}/${FILE}`, groupName: name, project: c.modResults });
    }
    return c;
  });
};
