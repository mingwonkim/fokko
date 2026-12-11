package expo.modules.fokkousage

import android.app.NotificationManager
import android.content.Context

/**
 * 집중 중 알림 보류: '방해 금지 권한'(알림 정책 접근)을 준 경우에만 방해 금지(우선순위만)를 켠다.
 * 켜기 전 상태를 기억했다가 끝나면 되돌린다. 앱이 죽어도 접근성 서비스가 집중 끝을 보고 되돌린다.
 */
object FocusDnd {
  private const val PREFS = "fokko_block"
  private const val KEY = "dndPrev"

  private fun nm(c: Context) = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  fun granted(c: Context): Boolean = nm(c).isNotificationPolicyAccessGranted

  fun start(c: Context): Boolean {
    if (!granted(c)) return false
    val p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    if (!p.contains(KEY)) p.edit().putInt(KEY, nm(c).currentInterruptionFilter).apply()
    nm(c).setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
    return true
  }

  fun stop(c: Context) {
    val p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    if (!p.contains(KEY)) return
    val prev = p.getInt(KEY, NotificationManager.INTERRUPTION_FILTER_ALL)
    if (granted(c)) runCatching { nm(c).setInterruptionFilter(prev) }
    p.edit().remove(KEY).apply()
  }

  /** 우리가 켠 방해 금지인데 집중이 이미 끝났으면 되돌린다(앱이 죽은 경우). */
  fun stopIfOver(c: Context) {
    if (!c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).contains(KEY)) return
    val until = BlockStore.config(c)?.optLong("focusUntil", 0L) ?: 0L
    if (until <= System.currentTimeMillis()) stop(c)
  }
}
