// Fokko 알림은 모두 기기 안에서 거는 알림이라 원격 푸시 권한(aps-environment)이 필요 없다.
// expo-notifications 가 자동으로 넣는 이 항목을 빼야 출시 번들(푸시 기능 꺼짐)로 서명된다.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['aps-environment'];
    return c;
  });
