import ActivityKit
import Foundation

/// 잠금 화면·다이나믹 아일랜드 남은 시간(Live Activity). 앱(FokkoIos 모듈)과 FocusActivity 확장이 같은 모양을 쓴다 —
/// 고치면 modules/fokko-ios/ios/FocusLiveAttributes.swift 와 똑같이.
struct FocusLiveAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var startedAt: Date
    var endsAt: Date
    /// focus(집중) · warmup(몸 풀기·산책) · rest(휴식)
    var phase: String
    var title: String
  }
}
