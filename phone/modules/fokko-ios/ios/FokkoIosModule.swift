import ActivityKit
import AVFoundation
import DeviceActivity
import ExpoModulesCore
import SwiftUI


/// 오늘(0시~지금) 이 아이폰의 앱별 사용 시간 보고서. 실제 그리기는 ActivityReport 확장이 한다.
/// filter 의 end 가 바뀌면 SwiftUI 가 보고서를 다시 요청한다 → 재요청 용도로 refresh 값을 바꾼다.
struct UsageReportRoot: View {
  let refresh: Date

  var body: some View {
    let start = Calendar.current.startOfDay(for: refresh)
    DeviceActivityReport(
      DeviceActivityReport.Context("TotalActivity"),
      filter: DeviceActivityFilter(segment: .daily(during: DateInterval(start: start, end: refresh)), users: .all, devices: .init([.iPhone]))
    )
    .id(refresh)
  }
}

class UsageReportView: ExpoView {
  private let host = UIHostingController(rootView: UsageReportRoot(refresh: Date()))
  private var retry: DispatchWorkItem?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    host.view.backgroundColor = .clear
    addSubview(host.view)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    host.view.frame = bounds
  }

  /// 부모 뷰컨트롤러에 정식 등록해야 SwiftUI 수명주기(보고서 요청)가 빠짐없이 돈다
  override func didMoveToWindow() {
    super.didMoveToWindow()
    guard window != nil else {
      retry?.cancel()
      host.willMove(toParent: nil)
      host.removeFromParent()
      return
    }
    if host.parent == nil, let parent = parentViewController() {
      parent.addChild(host)
      host.didMove(toParent: parent)
    }
    // 확장이 늦게 떠서 첫 요청이 비는 경우가 있다 → 지금 한 번, 1초 뒤 한 번 다시 요청
    reload()
    let work = DispatchWorkItem { [weak self] in self?.reload() }
    retry = work
    DispatchQueue.main.asyncAfter(deadline: .now() + 1.0, execute: work)
  }

  func reload() {
    host.rootView = UsageReportRoot(refresh: Date())
  }

  private func parentViewController() -> UIViewController? {
    var responder: UIResponder? = self
    while let r = responder {
      if let vc = r as? UIViewController { return vc }
      responder = r.next
    }
    return nil
  }
}

enum AudioWatch {
  static var interrupted = false
}

public class FokkoIosModule: Module {
  private var interruptionObserver: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("FokkoIos")
    /// 소리 끊김(전화·Siri·에어팟 알림 읽기 등)이 끝났을 때 JS 에 알린다. expo-audio 는 iOS 가 '다시 틀어도 됨'을
    /// 줄 때만 다시 틀지만, 옛 Fokko 는 끝나면 늘 다시 틀었다(docs/v4/parity/background-audio.md) → JS 가 다시 튼다.
    Events("audioInterruptionEnded")
    OnCreate {
      self.interruptionObserver = NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
        let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
        let ended = raw.flatMap(AVAudioSession.InterruptionType.init(rawValue:)) == .ended
        AudioWatch.interrupted = !ended
        if ended { self?.sendEvent("audioInterruptionEnded", [:]) }
      }
    }
    OnDestroy {
      if let o = self.interruptionObserver { NotificationCenter.default.removeObserver(o) }
    }
    /// 지금 소리 끊김 중인지(끊김 중엔 다시 틀지 않는다)
    Function("audioInterrupted") { () -> Bool in
      AudioWatch.interrupted
    }
    /// 잠금 화면·다이나믹 아일랜드 남은 시간. 이미 떠 있으면 내용만 바꾼다(ms 단위 시각)
    Function("liveStart") { (phase: String, title: String, startedAt: Double, endsAt: Double) in
      guard #available(iOS 16.2, *) else { return }
      FocusLive.start(.init(startedAt: Date(timeIntervalSince1970: startedAt / 1000), endsAt: Date(timeIntervalSince1970: endsAt / 1000), phase: phase, title: String(title.prefix(80))))
    }
    /// 설정 › Fokko › 실시간 현황이 켜져 있는지(꺼져 있으면 잠금 화면에 안 뜬다)
    Function("liveEnabled") { () -> Bool in
      guard #available(iOS 16.2, *) else { return true }
      return ActivityAuthorizationInfo().areActivitiesEnabled
    }
    /// 이어폰(유선·블루투스·USB)으로 소리가 나가고 있는지 — 이어폰이 빠지면 소리를 죽이고 다시 끼면 살리는 데 쓴다
    Function("headphones") { () -> Bool in
      let kinds: Set<AVAudioSession.Port> = [.headphones, .bluetoothA2DP, .bluetoothHFP, .bluetoothLE, .usbAudio]
      return AVAudioSession.sharedInstance().currentRoute.outputs.contains { kinds.contains($0.portType) }
    }
    /// 개발판 진단: 오디오 세션 끊김·출력 경로 변경을 네이티브에서 바로 파일에 적는다(JS 가 멈춰도 남음).
    /// Documents/audio-native-log.txt 에 덧붙인다. JS 는 개발판에서만 부른다.
    Function("audioLogStart") {
      AudioNativeLog.start()
    }
    Function("liveEnd") {
      guard #available(iOS 16.2, *) else { return }
      FocusLive.end()
    }
    View(UsageReportView.self) {
      /// JS 에서 값을 바꾸면 보고서를 다시 요청 (새로고침 버튼)
      Prop("reloadKey") { (view: UsageReportView, _: Double) in
        view.reload()
      }
    }
  }
}

@available(iOS 16.2, *)
enum FocusLive {
  static func start(_ state: FocusLiveAttributes.ContentState) {
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    let content = ActivityContent(state: state, staleDate: state.endsAt)
    let all = Activity<FocusLiveAttributes>.activities
    if let a = all.first {
      Task { await a.update(content) }
      for extra in all.dropFirst() { Task { await extra.end(nil, dismissalPolicy: .immediate) } }
      return
    }
    _ = try? Activity.request(attributes: FocusLiveAttributes(), content: content)
  }

  static func end() {
    for a in Activity<FocusLiveAttributes>.activities {
      Task { await a.end(nil, dismissalPolicy: .immediate) }
    }
  }
}


/// 개발판 소리 진단(docs/v4/parity/background-audio.md). 한 번만 등록하고 파일 끝에 덧붙인다.
enum AudioNativeLog {
  private static var started = false
  private static let url = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("audio-native-log.txt")

  static func write(_ msg: String) {
    let line = "\(ISO8601DateFormatter().string(from: Date())) \(msg)\n"
    guard let data = line.data(using: .utf8) else { return }
    if let h = try? FileHandle(forWritingTo: url) {
      h.seekToEndOfFile(); h.write(data); try? h.close()
    } else {
      try? data.write(to: url)
    }
  }

  private static func route() -> String {
    let s = AVAudioSession.sharedInstance()
    return s.currentRoute.outputs.map { "\($0.portType.rawValue):\($0.portName)" }.joined(separator: ",") + " cat=\(s.category.rawValue) opts=\(s.categoryOptions.rawValue) other=\(s.isOtherAudioPlaying)"
  }

  static func start() {
    if started { return }
    started = true
    let nc = NotificationCenter.default
    write("native start route=\(route())")
    nc.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: nil) { n in
      let type = (n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt).flatMap(AVAudioSession.InterruptionType.init(rawValue:))
      let opts = n.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0
      var reason = "-"
      if #available(iOS 14.5, *), let r = n.userInfo?[AVAudioSessionInterruptionReasonKey] as? UInt { reason = "\(r)" }
      write("interruption \(type == .began ? "began" : type == .ended ? "ended" : "?") shouldResume=\(opts & 1 == 1) reason=\(reason) route=\(route())")
    }
    nc.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: nil) { n in
      let r = n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt ?? 999
      let prev = (n.userInfo?[AVAudioSessionRouteChangePreviousRouteKey] as? AVAudioSessionRouteDescription)?.outputs.map { $0.portType.rawValue }.joined(separator: ",") ?? "-"
      write("route reason=\(r) prev=\(prev) now=\(route())")
    }
    nc.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: nil) { _ in write("mediaServicesWereReset") }
    nc.addObserver(forName: AVAudioSession.silenceSecondaryAudioHintNotification, object: nil, queue: nil) { n in write("silenceHint \(n.userInfo?[AVAudioSessionSilenceSecondaryAudioHintTypeKey] ?? "-")") }
    nc.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: nil) { _ in write("app background route=\(route())") }
    nc.addObserver(forName: UIApplication.willEnterForegroundNotification, object: nil, queue: nil) { _ in write("app foreground") }
    nc.addObserver(forName: UIApplication.protectedDataWillBecomeUnavailableNotification, object: nil, queue: nil) { _ in write("screen locked (protected data off)") }
    nc.addObserver(forName: UIApplication.protectedDataDidBecomeAvailableNotification, object: nil, queue: nil) { _ in write("screen unlocked") }
    nc.addObserver(forName: UIApplication.willTerminateNotification, object: nil, queue: nil) { _ in write("app willTerminate") }
  }
}
