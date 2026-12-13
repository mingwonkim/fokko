package expo.modules.fokkousage

import android.content.Context
import android.content.Intent
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONObject
import java.util.Calendar

/**
 * 캐릭터 개입 판정(PRD 5-6 B·C·D·E). 접근성 이벤트의 앱 이름·시각, 그리고 유튜브·인스타·웹툰 앱에서만
 * 화면 요소 ID(쇼츠·릴스 화면인지, 영상 제목이 바뀌었는지)를 본다. 본 내용은 저장·전송하지 않는다.
 * 화면 요소 ID는 앱 업데이트에 바뀔 수 있다 → 설정에서 '실험' 표시.
 */
object NudgeDetector {
  private const val YT = "com.google.android.youtube"
  private const val IG = "com.instagram.android"
  val WEBTOON = setOf("com.nhn.android.webtoon", "com.kakao.page", "com.kakaoent.kakaowebtoon")
  val CONTENT_APPS = setOf(YT, IG)
  private val SHORTS_IDS = mapOf(
    YT to listOf("reel_recycler", "reel_player_page_container", "reel_watch_player"),
    IG to listOf("clips_viewer_view_pager", "clips_video_container", "clips_viewer_container"),
  )
  private val COOLDOWN_MIN = mapOf("appHopping" to 10, "videoSkipping" to 15, "shortsReels" to 15, "webtoon" to 20)
  private const val DAILY_MAX = 12

  private val switches = ArrayDeque<Pair<Long, String>>() // (시각, 앞에 온 앱)
  private var lastFront: String? = null
  private var shortsSince = 0L
  private var videoTitle: String? = null
  private val videoStarts = ArrayDeque<Long>()
  private var episodes = 0
  private var lastEpisodeAt = 0L
  private var lastContentCheck = 0L

  /** 앞에 뜬 앱이 바뀔 때(창 상태 변경) */
  fun onWindow(c: Context, pkg: String, cls: String?, cfg: JSONObject, ignore: Set<String>): String? {
    val now = System.currentTimeMillis()
    val n = cfg.optJSONObject("nudges") ?: return null
    if (pkg != lastFront) {
      lastFront = pkg
      if (pkg !in ignore) {
        switches.addLast(now to pkg)
        while (switches.isNotEmpty() && now - switches.first().first > 60_000) switches.removeFirst()
      }
      if (pkg != YT && pkg != IG) shortsSince = 0L
    }
    val level = n.optInt("level", 1)
    if (n.optBoolean("appHopping") && switches.map { it.second }.zipWithNext().count { (a, b) -> a != b } >= intArrayOf(7, 5, 4)[level]) {
      switches.clear()
      return fire(c, "appHopping", n)
    }
    if (n.optBoolean("webtoon") && pkg in WEBTOON && cls != null && cls.contains("viewer", ignoreCase = true)) {
      // 회차 뷰어 화면이 새로 열릴 때마다 한 화로 센다(간격이 길면 처음부터)
      val gap = n.optInt("webtoonGapMin", 10) * 60_000L
      episodes = if (now - lastEpisodeAt <= gap) episodes + 1 else 1
      lastEpisodeAt = now
      if (episodes >= n.optInt("webtoonEps", 3)) { episodes = 0; return fire(c, "webtoon", n) }
    }
    return null
  }

  /** 유튜브·인스타 화면 내용이 바뀔 때 — 2초에 한 번만 확인 */
  fun onContent(c: Context, pkg: String, root: AccessibilityNodeInfo?, cfg: JSONObject, force: Boolean = false): String? {
    if (pkg != YT && pkg != IG) return null
    val n = cfg.optJSONObject("nudges") ?: return null
    val now = System.currentTimeMillis()
    if (!force && now - lastContentCheck < 2000) return null
    lastContentCheck = now
    root ?: return null
    val level = n.optInt("level", 1)
    if (n.optBoolean("shortsReels")) {
      val inShorts = SHORTS_IDS[pkg]!!.any { root.findAccessibilityNodeInfosByViewId("$pkg:id/$it").isNotEmpty() }
      if (!inShorts) shortsSince = 0L
      else if (shortsSince == 0L) shortsSince = now
      else if (now - shortsSince >= intArrayOf(5, 3, 2)[level] * 60_000L) { shortsSince = 0L; return fire(c, "shortsReels", n) }
    }
    if (n.optBoolean("videoSkipping") && pkg == YT) {
      // 2026-12 유튜브는 제목에 ID가 없다: 재생 화면 목록(watch_list)의 첫 글자 칸이 제목. 옛 ID도 먼저 본다.
      // 제목은 '바뀌었는지' 비교에만 쓰고 저장하지 않는다.
      val title = root.findAccessibilityNodeInfosByViewId("$YT:id/title").firstOrNull()?.text?.toString()
        ?: root.findAccessibilityNodeInfosByViewId("$YT:id/video_title").firstOrNull()?.text?.toString()
        ?: root.takeIf { it.findAccessibilityNodeInfosByViewId("$YT:id/video_metadata_layout").isNotEmpty() } // 스크롤해 댓글이 맨 위면 안 읽음
          ?.findAccessibilityNodeInfosByViewId("$YT:id/watch_list")?.firstOrNull()?.let { firstText(it, 6) }
      if (title != null && title != videoTitle) {
        // 바로 전 영상을 90초 안에 넘겼으면 '넘김'으로 남긴다
        val prev = videoStarts.lastOrNull()
        if (prev != null && now - prev >= 90_000) videoStarts.clear()
        videoTitle = title
        videoStarts.addLast(now)
        while (videoStarts.isNotEmpty() && now - videoStarts.first() > 10 * 60_000) videoStarts.removeFirst()
        if (videoStarts.size >= intArrayOf(8, 6, 4)[level]) { videoStarts.clear(); return fire(c, "videoSkipping", n) }
      }
    }
    return null
  }

  /** 깊이 우선으로 처음 나오는 5자 이상 글자(재생 화면 제목 찾기용) */
  private fun firstText(n: AccessibilityNodeInfo, depth: Int): String? {
    n.text?.toString()?.takeIf { it.length >= 5 }?.let { return it }
    if (depth == 0) return null
    for (i in 0 until n.childCount) n.getChild(i)?.let { c -> firstText(c, depth - 1)?.let { return it } }
    return null
  }

  /** 쇼츠·릴스를 보는 중이면 문턱까지 남은 ms(가만히 한 편만 봐도 화면 변화 없이 확인하려고), 아니면 null */
  fun msUntilShortsDue(cfg: JSONObject): Long? {
    if (shortsSince == 0L) return null
    val level = cfg.optJSONObject("nudges")?.optInt("level", 1) ?: return null
    return maxOf(0L, shortsSince + intArrayOf(5, 3, 2)[level] * 60_000L - System.currentTimeMillis())
  }

  /** 무료 하루 횟수가 있는 종류(domain/plus PLUS_NUDGES 와 같음) */
  private val COUNTED = setOf("shortsReels", "webtoon", "videoSkipping")

  /** 오늘(기기 시간 자정 기준) 날짜 열쇠 — domain/plus dayKey 와 같은 값 */
  private fun dayKey(): Int { val k = Calendar.getInstance(); return k.get(Calendar.YEAR) * 10000 + (k.get(Calendar.MONTH) + 1) * 100 + k.get(Calendar.DAY_OF_MONTH) }

  /** 쉬는 시간·하루 최대 횟수·무료 하루 한도(nudges.contentDailyMax, 0 = 플러스 무제한)를 지키면 kind, 아니면 null */
  private fun fire(c: Context, kind: String, n: JSONObject): String? {
    val p = c.getSharedPreferences("fokko_nudge", Context.MODE_PRIVATE)
    val now = System.currentTimeMillis()
    val day = dayKey()
    val count = if (p.getInt("day", -1) == day) p.getInt("count", 0) else 0
    if (count >= DAILY_MAX) return null
    val freeMax = n.optInt("contentDailyMax", 0)
    val counted = if (p.getInt("cday", -1) == day) p.getInt("ccount", 0) else 0
    if (kind in COUNTED && freeMax > 0 && counted >= freeMax) return null
    if (now - p.getLong("at_$kind", 0L) < COOLDOWN_MIN[kind]!! * 60_000L) return null
    val e = p.edit().putInt("day", day).putInt("count", count + 1).putLong("at_$kind", now)
    if (kind in COUNTED) e.putInt("cday", day).putInt("ccount", counted + 1)
    e.apply()
    return kind
  }

  /** 런처(홈 화면) 앱들 — 빠른 전환 셈에서 뺀다 */
  fun launchers(c: Context): Set<String> =
    c.packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)
      .map { it.activityInfo.packageName }.toSet()
}
