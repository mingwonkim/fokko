package expo.modules.fokkousage

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent

/**
 * 앞에 뜬 앱의 패키지 이름으로 잠금(한계·잠금 시간·집중)을 판단하고, 켠 개입만 판정한다.
 * 화면 요소는 유튜브·인스타에서 쇼츠·릴스 화면 ID와 영상 제목 바뀜만 본다(NudgeDetector).
 */
class FokkoBlockService : AccessibilityService() {
  private var lastPkg: String? = null
  private var lastAt = 0L
  private val launchers by lazy { NudgeDetector.launchers(this) }
  private val handler = Handler(Looper.getMainLooper())
  private val recheck = Runnable {
    val root = rootInActiveWindow ?: return@Runnable
    val pkg = root.packageName?.toString() ?: return@Runnable
    val cfg = BlockStore.config(this) ?: return@Runnable
    NudgeDetector.onContent(this, pkg, root, cfg, force = true)?.let { open("nudge?kind=$it&app=${Uri.encode(pkg)}") }
  }
  private var lastCheckAt = 0L
  /** 앱이 앞에 올 때 한 번만 보면, 이벤트를 놓치거나(서비스 막 연결·재시작) 앱 안에 있는 동안 잠금 시간이
   *  시작될 때 못 막는다. 그래서 15초마다 지금 앞에 있는 앱을 다시 본다. */
  private val tick = object : Runnable {
    override fun run() {
      BlockStore.beat(this@FokkoBlockService)
      FocusDnd.stopIfOver(this@FokkoBlockService)
      rootInActiveWindow?.packageName?.toString()?.let { checkBlock(it) }
      handler.postDelayed(this, 15_000)
    }
  }

  override fun onServiceConnected() {
    handler.post(tick)
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    super.onDestroy()
  }

  /** 막아야 하면 한계 화면을 띄우고 true */
  private fun checkBlock(pkg: String): Boolean {
    if (pkg == packageName) return false
    lastCheckAt = System.currentTimeMillis()
    val reason = BlockStore.blockReason(this, pkg) ?: return false
    open("limit-reached?reason=$reason&app=${Uri.encode(pkg)}")
    return true
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    event ?: return
    val pkg = event.packageName?.toString() ?: return
    if (pkg == packageName) return
    if (event.eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED) {
      if (System.currentTimeMillis() - lastCheckAt > 5_000 && checkBlock(pkg)) return // 화면이 바뀌는 동안 5초마다 잠금 재확인
      if (pkg !in NudgeDetector.CONTENT_APPS) return // 개입용 화면 요소는 유튜브·인스타만 본다
      val cfg = BlockStore.config(this) ?: return
      NudgeDetector.onContent(this, pkg, rootInActiveWindow, cfg)?.let { open("nudge?kind=$it&app=${Uri.encode(pkg)}") }
      handler.removeCallbacks(recheck)
      NudgeDetector.msUntilShortsDue(cfg)?.let { handler.postDelayed(recheck, it + 500) }
      return
    }
    if (event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val now = System.currentTimeMillis()
    if (pkg == lastPkg && now - lastAt < 1500) return // 같은 앱의 연속 이벤트
    lastPkg = pkg; lastAt = now
    val cfg = BlockStore.config(this) ?: return
    if (checkBlock(pkg)) return
    val ignore = launchers + BlockStore.essentialPackages(this) + BlockStore.studyPackages(cfg) + setOf("com.android.systemui", packageName)
    NudgeDetector.onWindow(this, pkg, event.className?.toString(), cfg, ignore)?.let { open("nudge?kind=$it&app=${Uri.encode(pkg)}") }
  }

  private fun open(path: String) {
    val intent = (packageManager.getLaunchIntentForPackage(packageName) ?: return).apply {
      action = Intent.ACTION_VIEW
      data = Uri.parse("fokko://$path")
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    startActivity(intent)
  }

  override fun onInterrupt() {}
}
