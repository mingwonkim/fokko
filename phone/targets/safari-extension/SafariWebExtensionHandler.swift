import Foundation
import SafariServices

/// 확장이 페이지에서 돌 때마다 마지막 동작 시각만 App Group 에 남긴다(앱의 'Safari 확장 연결됨' 표시용). 주소는 받지 않는다.
class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
  func beginRequest(with context: NSExtensionContext) {
    let appId = (Bundle.main.bundleIdentifier ?? "").replacingOccurrences(of: ".safari", with: "")
    UserDefaults(suiteName: "group.\(appId)")?.set(Date().timeIntervalSince1970, forKey: "safariLastSeen")
    context.completeRequest(returningItems: [], completionHandler: nil)
  }
}
