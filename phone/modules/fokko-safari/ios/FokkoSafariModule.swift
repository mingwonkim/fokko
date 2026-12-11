import ExpoModulesCore

/// 사파리 확장이 App Group 에 남긴 마지막 동작 시각(초, 없으면 0).
public class FokkoSafariModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FokkoSafari")
    Function("getLastSeen") { () -> Double in
      let id = Bundle.main.bundleIdentifier ?? ""
      return UserDefaults(suiteName: "group.\(id)")?.double(forKey: "safariLastSeen") ?? 0
    }
  }
}
