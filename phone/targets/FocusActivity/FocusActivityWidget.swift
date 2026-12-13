import ActivityKit
import SwiftUI
import WidgetKit

/// 집중 중 잠금 화면 카드 + 다이나믹 아일랜드: 단계·남은 시간·할 일. 시계와 링은 시스템이 줄여 줘서 앱이 잠들어도 흐른다.
@main
struct FocusActivityBundle: WidgetBundle {
  var body: some Widget { FocusActivityWidget() }
}

// 앱 파스텔 토큰(src/ui/tokens.ts)과 같은 색
private let blushBg = Color(red: 0xFD / 255, green: 0xEE / 255, blue: 0xF1 / 255)
private let blushStrong = Color(red: 0xD9 / 255, green: 0x8A / 255, blue: 0x98 / 255)
private let blushInk = Color(red: 0x9A / 255, green: 0x3B / 255, blue: 0x50 / 255)
private let mintStrong = Color(red: 0x4F / 255, green: 0xA5 / 255, blue: 0x7F / 255)
private let ink = Color(red: 0x3B / 255, green: 0x46 / 255, blue: 0x60 / 255)

private extension FocusLiveAttributes.ContentState {
  var head: String {
    switch phase {
    case "warmup": return "몸 풀기"
    case "rest": return "휴식 중"
    default: return "집중 중"
    }
  }
  var icon: String { phase == "focus" ? "hare.fill" : (phase == "rest" ? "cup.and.saucer.fill" : "figure.walk") }
  var tint: Color { phase == "focus" ? blushStrong : mintStrong }
  var range: ClosedRange<Date> { startedAt...max(endsAt, startedAt.addingTimeInterval(1)) }
}

private func clock(_ s: FocusLiveAttributes.ContentState) -> Text {
  Text(timerInterval: Date()...max(s.endsAt, Date()), countsDown: true).monospacedDigit()
}

private func ring(_ s: FocusLiveAttributes.ContentState, size: CGFloat) -> some View {
  ZStack {
    ProgressView(timerInterval: s.range, countsDown: true, label: { EmptyView() }, currentValueLabel: { EmptyView() })
      .progressViewStyle(.circular)
      .tint(s.tint)
    Image(systemName: s.icon).font(.system(size: size * 0.36, weight: .bold)).foregroundStyle(s.tint)
  }
  .frame(width: size, height: size)
}

struct FocusActivityWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: FocusLiveAttributes.self) { ctx in
      let s = ctx.state
      HStack(spacing: 16) {
        ring(s, size: 64)
        VStack(alignment: .leading, spacing: 2) {
          Label(s.head, systemImage: s.icon).font(.subheadline.weight(.bold)).foregroundStyle(blushInk)
          clock(s).font(.system(size: 44, weight: .heavy, design: .rounded)).minimumScaleFactor(0.5).lineLimit(1)
          if !s.title.isEmpty { Text(s.title).font(.subheadline.weight(.semibold)).lineLimit(1) }
        }
        Spacer(minLength: 0)
      }
      .foregroundStyle(ink)
      .padding(.horizontal, 18)
      .padding(.vertical, 14)
      .activityBackgroundTint(blushBg.opacity(0.9))
      .activitySystemActionForegroundColor(ink)
    } dynamicIsland: { ctx in
      let s = ctx.state
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Label(s.head, systemImage: s.icon).font(.headline).foregroundStyle(s.tint)
        }
        DynamicIslandExpandedRegion(.trailing) {
          clock(s).font(.title2.weight(.semibold)).multilineTextAlignment(.trailing).frame(maxWidth: 90)
        }
        DynamicIslandExpandedRegion(.bottom) {
          if !s.title.isEmpty { Text(s.title).font(.caption).foregroundStyle(.secondary).lineLimit(1) }
        }
      } compactLeading: {
        ring(s, size: 22)
      } compactTrailing: {
        clock(s).frame(width: 44).multilineTextAlignment(.trailing).foregroundStyle(s.tint)
      } minimal: {
        ring(s, size: 22)
      }
    }
  }
}
