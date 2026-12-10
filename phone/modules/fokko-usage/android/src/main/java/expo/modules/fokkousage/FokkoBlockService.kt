package expo.modules.fokkousage

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.net.Uri
import android.view.accessibility.AccessibilityEvent

/**
 * 앞에 뜬 앱의 패키지 이름만 확인해, 잠근 앱이면 Fokko 의 한계 화면을 띄운다. 화면 내용은 읽지 않는다.
 */
class FokkoBlockService : AccessibilityService() {
  private var lastPkg: String? = null
  private var lastAt = 0L

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val pkg = event.packageName?.toString() ?: return
    val now = System.currentTimeMillis()
    if (pkg == lastPkg && now - lastAt < 1500) return // 같은 앱의 연속 이벤트
    lastPkg = pkg; lastAt = now
    val reason = BlockStore.blockReason(this, pkg) ?: return
    val uri = Uri.parse("fokko://limit-reached?reason=$reason&app=${Uri.encode(pkg)}")
    val intent = (packageManager.getLaunchIntentForPackage(packageName) ?: return).apply {
      action = Intent.ACTION_VIEW
      data = uri
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }
    startActivity(intent)
  }

  override fun onInterrupt() {}
}
