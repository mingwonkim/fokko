import Foundation
import SafariServices
import Security

/// 확장이 페이지에서 돌 때마다 마지막 동작 시각을 앱과 같은 키체인 그룹에 남기고(앱의 'Safari 확장 연결됨' 표시용),
/// 앱이 남긴 Fokko 플러스 여부를 돌려준다(플러스일 때만 카드를 띄운다). 주소는 받지 않는다.
class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
  func beginRequest(with context: NSExtensionContext) {
    let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "fokko", kSecAttrAccount as String: "safariLastSeen"]
    SecItemDelete(query as CFDictionary)
    var add = query
    add[kSecValueData as String] = Data(String(Date().timeIntervalSince1970).utf8)
    add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
    SecItemAdd(add as CFDictionary, nil)

    let reply = NSExtensionItem()
    reply.userInfo = [SFExtensionMessageKey: ["plus": readPlus()]]
    context.completeRequest(returningItems: [reply], completionHandler: nil)
  }

  private func readPlus() -> Bool {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "fokko",
      kSecAttrAccount as String: "plus", kSecReturnData as String: true,
    ]
    var out: CFTypeRef?
    guard SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return false }
    return String(decoding: data, as: UTF8.self) == "1"
  }
}
