package expo.modules.fokkousage

import android.content.Context
import android.content.Intent
import android.provider.AlarmClock
import android.provider.Settings
import android.telecom.TelecomManager
import android.provider.Telephony
import org.json.JSONObject
import java.util.Calendar

/**
 * JS가 setConfig 로 넣은 잠금 설정(SharedPreferences JSON). 접근성 서비스가 앱 화면 없이도 직접 읽는다.
 * 규칙은 phone/src/domain/rules.ts blockState 와 같다: 공부 앱은 항상 열림, 하루 한계 도달 뒤엔 잠깐 열기 불가,
 * 잠깐 열기 중이면 잠금 시간도 통과, 잠금 시간 중이면 막힘.
 */
object BlockStore {
  private const val PREFS = "fokko_block"
  private const val KEY = "config"
  private var usedCache: Pair<Long, Double>? = null

  fun setConfig(c: Context, json: String) {
    c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
    usedCache = null
  }

  /** 서비스가 살아 있다는 표시(15초마다). 켜져 있는데 오래됐으면 '멈춤'(앱 업데이트 뒤 다시 안 붙는 경우 등). */
  fun beat(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong("beat", System.currentTimeMillis()).apply()
  fun lastBeat(c: Context): Long = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong("beat", 0L)

  fun getConfig(c: Context): String? = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)

  fun config(c: Context): JSONObject? = getConfig(c)?.let { runCatching { JSONObject(it) }.getOrNull() }

  private fun strings(o: JSONObject, key: String): Set<String> {
    val arr = o.optJSONArray(key) ?: return emptySet()
    return (0 until arr.length()).map { arr.getString(it) }.toSet()
  }

  /** 막아야 하면 이유("focus" | "limit" | "schedule"), 아니면 null */
  fun blockReason(c: Context, pkg: String): String? {
    if (pkg == c.packageName) return null
    val cfg = config(c) ?: return null
    // 집중 중 대부분 잠금(주인님 12/15): 열어 둘 앱·공부 앱·필수 앱(전화·문자·설정·홈 등)·실행 아이콘 없는 시스템 화면(키보드·알림창)만 빼고 막는다
    val focusing = cfg.optLong("focusUntil", 0L) > System.currentTimeMillis()
    val focusAll = focusing && cfg.optBoolean("focusAll", false)
    if (focusAll) {
      val open = pkg in strings(cfg, "focusAllow") || pkg in strings(cfg, "study") || pkg in essentialPackages(c) || !launchable(c, pkg)
      if (!open) return "focus"
    }
    if (pkg !in strings(cfg, "locked")) return null
    if (pkg in strings(cfg, "study")) return null
    if (pkg in essentialPackages(c)) return null // 전화·문자·설정·홈 등은 저장값에 들어 있어도 항상 허용
    if (focusing) return "focus" // 집중 중엔 잠글 앱 모두 잠김(열어 둘 앱으로 골라도 잠글 앱이면 잠김 — iOS 와 같게)
    val limit = cfg.optDouble("limitMin", 0.0)
    if (limit > 0 && countedMinutesToday(c, strings(cfg, "study")) >= limit) return "limit"
    if (cfg.optLong("peekUntil", 0L) > System.currentTimeMillis()) return null
    return if (anyScheduleActive(cfg, Calendar.getInstance())) "schedule" else null
  }

  /** 한계 계산에 들어가는 오늘 분 = 화면 − 통화 − 공부 앱. 접근성 이벤트마다 부르므로 30초 캐시. */
  private fun countedMinutesToday(c: Context, study: Set<String>): Double {
    val now = System.currentTimeMillis()
    usedCache?.let { (at, v) -> if (now - at < 30_000) return v }
    val from = UsageStore.startOfDay(0)
    val (screen, call) = UsageStore.screenAndCallMinutes(c, from, now, live = true)
    val per = if (study.isEmpty()) emptyMap() else UsageStore.appForegroundMinutes(c, from, now)
    val v = maxOf(0.0, screen - call - study.sumOf { per[it] ?: 0.0 })
    usedCache = now to v
    return v
  }

  /** schedules: [{startMin, endMin, days:[0=일..6=토], enabled}] — 자정 넘김은 전날 요일 기준 */
  private fun anyScheduleActive(cfg: JSONObject, cal: Calendar): Boolean {
    val list = cfg.optJSONArray("schedules") ?: return false
    val day = cal.get(Calendar.DAY_OF_WEEK) - 1
    val prev = (day + 6) % 7
    val min = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    for (i in 0 until list.length()) {
      val s = list.getJSONObject(i)
      if (!s.optBoolean("enabled", true)) continue
      val arr = s.getJSONArray("days")
      val days = (0 until arr.length()).map { arr.getInt(it) }.toSet()
      val start = s.getInt("startMin")
      val end = s.getInt("endMin")
      val active = if (start < end) day in days && min >= start && min < end
      else (day in days && min >= start) || (prev in days && min < end)
      if (active) return true
    }
    return false
  }

  fun studyPackages(cfg: JSONObject): Set<String> = strings(cfg, "study")

  fun commPackages(c: Context): Set<String> {
    val sms = Telephony.Sms.getDefaultSmsPackage(c)
    val dialer = (c.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager)?.defaultDialerPackage
    return setOfNotNull(sms, dialer)
  }

  private val launchableCache = HashMap<String, Boolean>()

  /** 홈 화면 아이콘이 있는 앱인가. 키보드·시스템 창·권한 대화상자처럼 아이콘 없는 패키지는 집중 중에도 막지 않는다 */
  private fun launchable(c: Context, pkg: String): Boolean =
    launchableCache.getOrPut(pkg) { c.packageManager.getLaunchIntentForPackage(pkg) != null }

  private var essentialCache: Pair<Long, Set<String>>? = null

  /** 항상 열려야 하는 앱: Fokko·전화·문자·연락처·긴급·설정·홈(런처)·시계/알람. 기본 앱이 바뀔 수 있어 10분 캐시. */
  fun essentialPackages(c: Context): Set<String> {
    val now = System.currentTimeMillis()
    essentialCache?.let { (at, v) -> if (now - at < 600_000) return v }
    val pm = c.packageManager
    fun resolve(i: Intent) = pm.queryIntentActivities(i, 0).map { it.activityInfo.packageName }
    val v = buildSet {
      add(c.packageName)
      addAll(commPackages(c))
      addAll(resolve(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)))
      addAll(resolve(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CONTACTS)))
      addAll(resolve(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MESSAGING)))
      addAll(resolve(Intent(Intent.ACTION_DIAL)))
      addAll(resolve(Intent(Settings.ACTION_SETTINGS)))
      addAll(resolve(Intent(AlarmClock.ACTION_SHOW_ALARMS)))
      addAll(resolve(Intent("com.android.phone.EmergencyDialer.DIAL")))
      addAll(listOf("com.android.settings", "com.android.emergency", "com.google.android.apps.safetyhub", "com.android.phone", "com.android.server.telecom"))
    }
    essentialCache = now to v
    return v
  }
}
