import ActivityKit
import SwiftUI
import WidgetKit

/// 집중 중 잠금 화면 카드 + 다이나믹 아일랜드: 단계·남은 시간·할 일. 시계와 링은 시스템이 줄여 줘서 앱이 잠들어도 흐른다.
@main
struct FocusActivityBundle: WidgetBundle {
  var body: some Widget { FocusActivityWidget() }
}

// 앱 토큰(src/ui/tokens.ts, v6 남색 '밤 달리기')과 같은 색: 집중 화면처럼 남색 밤 + 크림 글자
private let night = Color(red: 0x23 / 255, green: 0x26 / 255, blue: 0x41 / 255)
private let cream = Color(red: 0xFB / 255, green: 0xF8 / 255, blue: 0xF3 / 255)
private let creamSub = cream.opacity(0.65)
// 색 2안: 진행 고리만 옅은 세이지(tokens nightSage #A9C2AB)
private let nightSage = Color(red: 0xA9 / 255, green: 0xC2 / 255, blue: 0xAB / 255)

private extension FocusLiveAttributes.ContentState {
  var head: String {
    switch phase {
    case "warmup": return "몸 풀기"
    case "rest": return "휴식 중"
    default: return "집중 중"
    }
  }
  var icon: String { phase == "focus" ? "hare.fill" : (phase == "rest" ? "cup.and.saucer.fill" : "figure.walk") }
  var tint: Color { phase == "focus" ? cream : creamSub }
  var range: ClosedRange<Date> { startedAt...max(endsAt, startedAt.addingTimeInterval(1)) }
}

private func clock(_ s: FocusLiveAttributes.ContentState) -> Text {
  Text(timerInterval: Date()...max(s.endsAt, Date()), countsDown: true).monospacedDigit()
}

private func ring(_ s: FocusLiveAttributes.ContentState, size: CGFloat) -> some View {
  ZStack {
    ProgressView(timerInterval: s.range, countsDown: true, label: { EmptyView() }, currentValueLabel: { EmptyView() })
      .progressViewStyle(.circular)
      .tint(s.phase == "focus" ? nightSage : creamSub)
    Image(systemName: s.icon).font(.system(size: size * 0.34, weight: .regular)).foregroundStyle(s.tint)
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
          Label(s.head, systemImage: s.icon).font(.subheadline.weight(.medium)).foregroundStyle(creamSub)
          clock(s).font(.system(size: 44, weight: .light, design: .serif)).minimumScaleFactor(0.5).lineLimit(1)
          if !s.title.isEmpty { Text(s.title).font(.subheadline.weight(.semibold)).lineLimit(1) }
        }
        Spacer(minLength: 0)
      }
      .foregroundStyle(cream)
      .padding(.horizontal, 18)
      .padding(.vertical, 14)
      .activityBackgroundTint(night)
      .activitySystemActionForegroundColor(cream)
    } dynamicIsland: { ctx in
      let s = ctx.state
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Label(s.head, systemImage: s.icon).font(.headline).foregroundStyle(s.tint)
        }
        DynamicIslandExpandedRegion(.trailing) {
          clock(s).font(.system(.title2, design: .serif).weight(.regular)).multilineTextAlignment(.trailing).frame(maxWidth: 90)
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
