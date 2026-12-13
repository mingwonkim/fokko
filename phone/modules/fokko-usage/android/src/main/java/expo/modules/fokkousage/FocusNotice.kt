package expo.modules.fokkousage

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build

/**
 * 집중·몸 풀기 중 잠금 화면에 남은 시간(옛 Fokko 와 같음): 시스템이 줄여 주는 시계라 앱이 잠들어도 흐른다.
 * 끝나는 시각에 저절로 사라진다(timeoutAfter). 눌러서 앱으로.
 */
object FocusNotice {
  private const val CHANNEL = "focus_live"
  private const val ID = 7301

  fun show(context: Context, head: String, title: String, endsAt: Long) {
    val nm = context.getSystemService(NotificationManager::class.java) ?: return
    if (Build.VERSION.SDK_INT >= 26) {
      nm.createNotificationChannel(NotificationChannel(CHANNEL, "집중 남은 시간", NotificationManager.IMPORTANCE_LOW).apply {
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        setShowBadge(false)
      })
    }
    val left = endsAt - System.currentTimeMillis()
    if (left <= 0) return cancel(context)
    val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
    val tap = open?.let { PendingIntent.getActivity(context, ID, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT) }
    @Suppress("DEPRECATION")
    val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, CHANNEL) else Notification.Builder(context)
    b.setSmallIcon(context.applicationInfo.icon)
      .setContentTitle(if (title.isEmpty()) head else "$head · $title")
      .setContentText("끝나면 알려 드릴게요")
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setCategory(Notification.CATEGORY_PROGRESS)
      .setShowWhen(true)
      .setWhen(endsAt)
      .setUsesChronometer(true)
    if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(true)
    if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(left)
    tap?.let { b.setContentIntent(it) }
    try { nm.notify(ID, b.build()) } catch (_: SecurityException) {} // 알림 권한 없음
  }

  fun cancel(context: Context) {
    context.getSystemService(NotificationManager::class.java)?.cancel(ID)
  }
}
