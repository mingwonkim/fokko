import ExpoModulesCore
import Security

/// 사파리 확장과 공유 키체인으로 주고받는 값: 확장 → 앱 마지막 동작 시각, 앱 → 확장 Fokko 플러스 여부.
public class FokkoSafariModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FokkoSafari")
    Function("getLastSeen") { () -> Double in
      let query: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "fokko",
        kSecAttrAccount as String: "safariLastSeen", kSecReturnData as String: true,
      ]
      var out: CFTypeRef?
      guard SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return 0 }
      return Double(String(decoding: data, as: UTF8.self)) ?? 0
    }
    Function("setPlus") { (on: Bool) in
      let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "fokko", kSecAttrAccount as String: "plus"]
      SecItemDelete(query as CFDictionary)
      var add = query
      add[kSecValueData as String] = Data((on ? "1" : "0").utf8)
      add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
      SecItemAdd(add as CFDictionary, nil)
    }
  }
}
