package expo.modules.fokkousage

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.os.Build
import android.os.PowerManager
import android.os.Process
import android.telecom.TelecomManager
import java.util.Calendar

/**
 * 사용 정보(UsageStatsManager) 읽기. 화면 내용은 읽지 않고, 앱 패키지와 화면 켜짐 시각만 본다.
 * 측정 방식은 같은 주인의 BrainFresh(brainrot) 앱에서 실기기 검증한 코드를 옮겨 왔다.
 */
object UsageStore {
  fun hasUsageAccess(c: Context): Boolean {
    val ops = c.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    return ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.packageName) == AppOpsManager.MODE_ALLOWED
  }

  /**
   * [화면 켜진 분, 그 안에서 통화 화면이 앞에 있던 분].
   * - 화면: SCREEN_INTERACTIVE ~ SCREEN_NON_INTERACTIVE. from 에 이미 켜져 있었으면 첫 이벤트가 꺼짐으로 온다.
   *   화면 이벤트가 하나도 없으면: 진행 중인 날(live)이고 지금 화면이 켜져 있을 때만 내내 켜져 있던 것, 그 밖엔 0.
   * - 통화: 통화 앱 화면의 ACTIVITY_RESUMED ~ PAUSED/STOPPED 중 화면 켜짐 구간과 겹치는 만큼.
   */
  fun screenAndCallMinutes(c: Context, from: Long, to: Long, live: Boolean): Pair<Double, Double> {
    if (!hasUsageAccess(c)) return 0.0 to 0.0
    val usm = c.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
      return usm.queryAndAggregateUsageStats(from, to).values.sumOf { it.totalTimeInForeground } / 60_000.0 to 0.0
    }
    val callPkgs = callPackages(c)
    val screen = ArrayList<LongArray>()
    val calls = ArrayList<LongArray>()
    var screenSince: Long? = null
    var sawScreen = false
    val callActive = HashSet<String>()
    var callSince: Long? = null
    var sawCall = false
    val events = usm.queryEvents(from, to)
    val e = UsageEvents.Event()
    while (events.hasNextEvent()) {
      events.getNextEvent(e)
      val t = e.timeStamp
      when (e.eventType) {
        UsageEvents.Event.SCREEN_INTERACTIVE -> { if (screenSince == null) screenSince = t; sawScreen = true }
        UsageEvents.Event.SCREEN_NON_INTERACTIVE, EVENT_DEVICE_SHUTDOWN -> {
          val start = screenSince ?: if (!sawScreen) from else null
          if (start != null) screen.add(longArrayOf(start, t))
          screenSince = null
          sawScreen = true
          if (e.eventType == EVENT_DEVICE_SHUTDOWN) {
            callSince?.let { calls.add(longArrayOf(it, t)) }
            callSince = null
            callActive.clear()
          }
        }
        EVENT_ACTIVITY_RESUMED -> if (e.packageName in callPkgs) {
          callActive.add(e.packageName + "/" + e.className)
          if (callSince == null) callSince = t
          sawCall = true
        }
        EVENT_ACTIVITY_PAUSED, EVENT_ACTIVITY_STOPPED -> if (e.packageName in callPkgs) {
          val wasActive = callActive.remove(e.packageName + "/" + e.className)
          if (!sawCall && !wasActive && e.eventType == EVENT_ACTIVITY_PAUSED) calls.add(longArrayOf(from, t))
          else if (callActive.isEmpty()) {
            callSince?.let { calls.add(longArrayOf(it, t)) }
            callSince = null
          }
          sawCall = true
        }
      }
    }
    if (screenSince != null) screen.add(longArrayOf(screenSince, to))
    else if (!sawScreen && live && isInteractive(c)) screen.add(longArrayOf(from, to))
    callSince?.let { calls.add(longArrayOf(it, to)) }

    val total = screen.sumOf { it[1] - it[0] }
    val callOverlap = screen.sumOf { s -> calls.sumOf { k -> maxOf(0L, minOf(s[1], k[1]) - maxOf(s[0], k[0])) } }
    return total / 60_000.0 to callOverlap / 60_000.0
  }

  /**
   * 앱별로 화면 앞에 떠 있던 분 (from~to 안만).
   * 화면(액티비티) 단위로 RESUMED 를 기억하고, 그 앱의 떠 있는 화면이 하나도 없어질 때 구간을 닫는다.
   * (한 앱 안에서 화면이 바뀌면 이전 화면의 늦은 STOPPED 가 오는데, 패키지 단위로 닫으면 그 뒤 시간이 빠진다.)
   * from 이전부터 떠 있던 앱은 첫 이벤트가 PAUSED 로 오므로 from 부터 센다. 지금 떠 있는 앱은 to 까지.
   */
  fun appForegroundMinutes(c: Context, from: Long, to: Long): Map<String, Double> {
    if (!hasUsageAccess(c)) return emptyMap()
    val usm = c.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val events = usm.queryEvents(from, to)
    val e = UsageEvents.Event()
    val since = HashMap<String, Long>() // 앱 → 앞에 뜬 시각
    val open = HashMap<String, HashSet<String>>() // 앱 → 떠 있는 화면들
    val seen = HashSet<String>()
    val total = HashMap<String, Long>()
    fun close(pkg: String, at: Long) {
      since.remove(pkg)?.let { total[pkg] = (total[pkg] ?: 0L) + (at - it) }
    }
    while (events.hasNextEvent()) {
      events.getNextEvent(e)
      val pkg = e.packageName ?: continue
      val cls = e.className ?: ""
      when (e.eventType) {
        EVENT_ACTIVITY_RESUMED -> {
          open.getOrPut(pkg) { HashSet() } += cls
          if (pkg !in since) since[pkg] = e.timeStamp
          seen += pkg
        }
        EVENT_ACTIVITY_PAUSED, EVENT_ACTIVITY_STOPPED -> {
          val screens = open[pkg]
          if (screens != null && screens.remove(cls)) {
            if (screens.isEmpty()) close(pkg, e.timeStamp)
          } else if (pkg !in seen && e.eventType == EVENT_ACTIVITY_PAUSED) {
            total[pkg] = (total[pkg] ?: 0L) + (e.timeStamp - from) // from 전부터 떠 있던 화면
          }
          seen += pkg
        }
        EVENT_DEVICE_SHUTDOWN -> {
          since.keys.toList().forEach { close(it, e.timeStamp) }
          open.clear()
        }
      }
    }
    since.keys.toList().forEach { close(it, to) }
    return total.mapValues { it.value / 60_000.0 }
  }

  private fun isInteractive(c: Context): Boolean =
    (c.getSystemService(Context.POWER_SERVICE) as? PowerManager)?.isInteractive ?: false

  // UsageEvents.Event 상수 (API 29+ 이름. 값은 MOVE_TO_FOREGROUND/BACKGROUND 와 같다)
  private const val EVENT_ACTIVITY_RESUMED = 1
  private const val EVENT_ACTIVITY_PAUSED = 2
  private const val EVENT_ACTIVITY_STOPPED = 23
  private const val EVENT_DEVICE_SHUTDOWN = 26

  /** 통화 중 화면을 띄우는 앱: 기본 전화 앱 + 제조사 통화 화면 */
  fun callPackages(c: Context): Set<String> {
    val dialer = (c.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager)?.defaultDialerPackage
    return setOfNotNull(dialer) + setOf("com.android.incallui", "com.samsung.android.incallui", "com.google.android.dialer", "com.android.server.telecom")
  }

  fun startOfDay(daysAgo: Int): Long = Calendar.getInstance().apply {
    add(Calendar.DAY_OF_YEAR, -daysAgo)
    set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
  }.timeInMillis
}
