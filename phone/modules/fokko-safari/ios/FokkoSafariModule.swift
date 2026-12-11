import ExpoModulesCore
import Security

/// 사파리 확장이 공유 키체인에 남긴 마지막 동작 시각(초, 없으면 0).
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
  }
}
