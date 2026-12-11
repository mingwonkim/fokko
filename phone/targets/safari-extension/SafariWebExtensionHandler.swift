import Foundation
import SafariServices
import Security

/// 확장이 페이지에서 돌 때마다 마지막 동작 시각만 앱과 같은 키체인 그룹에 남긴다(앱의 'Safari 확장 연결됨' 표시용). 주소는 받지 않는다.
class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
  func beginRequest(with context: NSExtensionContext) {
    let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "fokko", kSecAttrAccount as String: "safariLastSeen"]
    SecItemDelete(query as CFDictionary)
    var add = query
    add[kSecValueData as String] = Data(String(Date().timeIntervalSince1970).utf8)
    add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
    SecItemAdd(add as CFDictionary, nil)
    context.completeRequest(returningItems: [], completionHandler: nil)
  }
}
