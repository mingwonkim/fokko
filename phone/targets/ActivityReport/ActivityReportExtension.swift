import DeviceActivity
import FamilyControls
import ManagedSettings
import SwiftUI

extension DeviceActivityReport.Context {
  /// 앱(host)의 DeviceActivityReport(.init("TotalActivity")) 와 이름이 같아야 한다
  static let totalActivity = Self("TotalActivity")
}

@main
struct FokkoActivityReport: DeviceActivityReportExtension {
  var body: some DeviceActivityReportScene {
    TotalActivityReport { TotalActivityView(report: $0) }
  }
}

/// 앱 한 줄
struct AppRow: Identifiable {
  let id: String
  let token: ApplicationToken?
  let name: String
  let duration: TimeInterval
}

struct ActivitySummary {
  /// 통화(전화 앱)를 뺀 화면 시간
  let screenTotal: TimeInterval
  let callTotal: TimeInterval
  let apps: [AppRow]
}

/// 전화 앱 — 통화는 화면을 보는 게 아니라 화면 시간·비율에서 뺀다
private let callBundleIds: Set<String> = ["com.apple.mobilephone"]

struct TotalActivityReport: DeviceActivityReportScene {
  let context: DeviceActivityReport.Context = .totalActivity
  let content: (ActivitySummary) -> TotalActivityView

  func makeConfiguration(representing data: DeviceActivityResults<DeviceActivityData>) async -> ActivitySummary {
    var byApp: [String: AppRow] = [:]
    var calls: TimeInterval = 0
    for await device in data {
      for await segment in device.activitySegments {
        for await category in segment.categories {
          for await app in category.applications {
            let bundleId = app.application.bundleIdentifier ?? ""
            if callBundleIds.contains(bundleId) {
              calls += app.totalActivityDuration
              continue
            }
            let key = bundleId.isEmpty ? (app.application.localizedDisplayName ?? UUID().uuidString) : bundleId
            let prev = byApp[key]?.duration ?? 0
            byApp[key] = AppRow(
              id: key,
              token: app.application.token,
              name: app.application.localizedDisplayName ?? bundleId,
              duration: prev + app.totalActivityDuration
            )
          }
        }
      }
    }
    let apps = byApp.values.filter { $0.duration >= 30 }.sorted { $0.duration > $1.duration }
    let total = apps.reduce(0) { $0 + $1.duration }
    return ActivitySummary(screenTotal: total, callTotal: calls, apps: Array(apps.prefix(20)))
  }
}

// MARK: - 화면 (Fokko 디자인 토큰 phone/src/ui/tokens.ts: 바탕 #F3F8F6, 카드 흰색, 강조 #246454, 막대 바탕 #DCE8E2)

// 앱 토큰(src/ui/tokens.ts v6 남색)과 같은 색
// 색 2안: 앱별 막대·비율 글자는 세이지(tokens accent #4C6A53)
private let accent = Color(red: 0x4C / 255, green: 0x6A / 255, blue: 0x53 / 255)
private let accentText = Color(red: 0x4C / 255, green: 0x6A / 255, blue: 0x53 / 255)
private let ink = Color(red: 0x2B / 255, green: 0x27 / 255, blue: 0x24 / 255)
private let sub = Color(red: 0x6B / 255, green: 0x62 / 255, blue: 0x5B / 255)
private let track = Color(red: 0xEC / 255, green: 0xE6 / 255, blue: 0xDC / 255)
private let bg = Color(red: 0xFB / 255, green: 0xF8 / 255, blue: 0xF3 / 255)
private let surface = Color(red: 0xF4 / 255, green: 0xEF / 255, blue: 0xE7 / 255)

/// 기기 언어가 한국어면 한국어, 그 밖은 영어 (앱의 src/i18n.ts 와 같은 규칙)
private let isKo = Locale.preferredLanguages.first?.hasPrefix("ko") ?? false
private func tr(_ ko: String, _ en: String) -> String { isKo ? ko : en }

private func minutesLabel(_ t: TimeInterval) -> String {
  let m = max(1, Int((t / 60).rounded()))
  let h = m / 60
  let r = m % 60
  if !isKo {
    if h == 0 { return "\(r)m" }
    return r == 0 ? "\(h)h" : "\(h)h \(r)m"
  }
  if h == 0 { return "\(r)분" }
  return r == 0 ? "\(h)시간" : "\(h)시간 \(r)분"
}

struct TotalActivityView: View {
  let report: ActivitySummary

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 12) {
        VStack(alignment: .leading, spacing: 4) {
          Text(tr("오늘 화면 본 시간", "Screen time today")).font(.system(size: 13, weight: .medium)).foregroundColor(sub)
          Text(minutesLabel(report.screenTotal)).font(.system(size: 40, weight: .regular, design: .serif)).foregroundColor(ink)
        }
        .padding(.horizontal, 4)

        if report.apps.isEmpty {
          Text(tr("아직 오늘 쓴 앱이 없어요", "No apps used yet today")).font(.system(size: 15)).foregroundColor(sub).padding(.top, 24)
        } else {
          VStack(spacing: 0) {
            let top = report.apps.first?.duration ?? 1
            ForEach(report.apps) { app in
              AppRowView(app: app, total: max(report.screenTotal, 1), top: max(top, 1))
            }
          }
          .padding(.vertical, 8)
          .padding(.horizontal, 16)
          .background(surface)
          .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
        }

        if report.callTotal >= 60 {
          VStack(alignment: .leading, spacing: 4) {
            Text(tr("통화 \(minutesLabel(report.callTotal))", "Calls \(minutesLabel(report.callTotal))")).font(.system(size: 16, weight: .semibold)).foregroundColor(ink)
            Text(tr("통화는 화면을 보는 게 아니라서 화면 시간에서 빠져요", "Calls aren't screen time, so they're left out")).font(.system(size: 13)).foregroundColor(sub)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(16)
          .background(surface)
          .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        }

        Text(tr("%는 오늘 앱별 시간 합계 기준이에요", "% of today's total app time")).font(.system(size: 13)).foregroundColor(sub).frame(maxWidth: .infinity)
      }
      .padding(16)
    }
    .background(bg)
  }
}

struct AppRowView: View {
  let app: AppRow
  let total: TimeInterval
  let top: TimeInterval

  var body: some View {
    HStack(spacing: 12) {
      Group {
        if let token = app.token {
          Label(token).labelStyle(.iconOnly).scaleEffect(1.6)
        } else {
          RoundedRectangle(cornerRadius: 10).fill(track)
        }
      }
      .frame(width: 40, height: 40)

      VStack(alignment: .leading, spacing: 6) {
        HStack(spacing: 8) {
          Group {
            if let token = app.token {
              Label(token).labelStyle(.titleOnly)
            } else {
              Text(app.name)
            }
          }
          .font(.system(size: 16, weight: .semibold))
          .foregroundColor(ink)
          .lineLimit(1)
          Spacer(minLength: 4)
          Text(minutesLabel(app.duration)).font(.system(size: 15, weight: .medium)).foregroundColor(ink)
          Text("\(Int((app.duration / total * 100).rounded()))%")
            .font(.system(size: 15, weight: .semibold))
            .foregroundColor(accentText)
            .frame(minWidth: 44, alignment: .trailing)
        }
        GeometryReader { geo in
          ZStack(alignment: .leading) {
            Capsule().fill(track)
            Capsule().fill(accent).frame(width: geo.size.width * CGFloat(app.duration / top))
          }
        }
        .frame(height: 6)
      }
    }
    .padding(.vertical, 10)
  }
}
