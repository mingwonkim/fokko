package expo.modules.fokkousage

import android.content.Context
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
    if (pkg !in strings(cfg, "locked")) return null
    if (pkg in strings(cfg, "study")) return null
    if (pkg in commPackages(c)) return null // 문자·전화는 항상 허용
    if (cfg.optLong("focusUntil", 0L) > System.currentTimeMillis()) return "focus" // 집중 중엔 잠글 앱 모두 잠김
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
}
