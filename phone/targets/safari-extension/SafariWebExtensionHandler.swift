import SafariServices

/// 확장은 기기 안에서만 세므로 앱과 주고받는 메시지는 없다. 사파리가 요구하는 빈 처리기.
class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
  func beginRequest(with context: NSExtensionContext) {
    context.completeRequest(returningItems: [], completionHandler: nil)
  }
}
