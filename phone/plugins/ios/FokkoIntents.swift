import AppIntents
import Foundation

/// 단축어 개인 자동화 '앱을 열 때 → 바로 실행'이 부르는 동작 (PRD 6-2 c, docs/v4/ios-parity.md (B)).
/// 연 시각을 App Group 에 남기고, 1분 안에 N번(단계별, JS 가 fokko_hop 에 적음) 넘게 열었으면
/// Fokko 를 앞으로 불러 토끼 화면을 띄운다. 앱이 그 기록을 fokko_pending_nudge 에서 읽는다(data/screentime.ios.ts).
@available(iOS 16.4, *)
struct FokkoAppOpenedIntent: AppIntent, ForegroundContinuableIntent {
  static var title: LocalizedStringResource = "Fokko에 앱 열림 알리기"
  static var description = IntentDescription("단축어 자동화 '앱을 열 때'에 넣어요. 짧은 시간에 앱을 자꾸 옮기면 Fokko 토끼가 한 번 물어봐요.")
  static var openAppWhenRun = false

  @available(iOS 26.0, *)
  static var supportedModes: IntentModes { [.background, .foreground(.dynamic)] }

  @Parameter(title: "앱 이름", default: "")
  var appName: String

  func perform() async throws -> some IntentResult {
    let group = Bundle.main.object(forInfoDictionaryKey: "REACT_NATIVE_DEVICE_ACTIVITY_APP_GROUP") as? String
    guard let d = group.flatMap({ UserDefaults(suiteName: $0) }) else { return .result() }
    let now = Date().timeIntervalSince1970
    let opens = ((d.array(forKey: "fokko_opens") as? [Double]) ?? []).filter { $0 > now - 600 } + [now]
    d.set(opens, forKey: "fokko_opens")

    let cfg = d.dictionary(forKey: "fokko_hop") ?? [:]
    let on = cfg["on"] as? Bool ?? false
    let perMin = cfg["perMin"] as? Int ?? 5
    let count = opens.filter { $0 > now - 60 }.count
    let lastNudge = d.double(forKey: "fokko_hop_last")
    guard on, count >= perMin, now - lastNudge > 300 else { return .result() } // 5분에 한 번까지

    d.set(now, forKey: "fokko_hop_last")
    d.set(["kind": "appHopping", "app": appName, "count": count, "at": now] as [String: Any], forKey: "fokko_pending_nudge")
    if #available(iOS 26.0, *) {
      try await continueInForeground(nil, alwaysConfirm: false)
    } else {
      try await requestToContinueInForeground()
    }
    return .result()
  }
}

@available(iOS 16.4, *)
struct FokkoShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: FokkoAppOpenedIntent(),
      phrases: ["\(.applicationName)에 앱 열림 알리기"],
      shortTitle: "앱 열림 알리기",
      systemImageName: "hare"
    )
  }
}
