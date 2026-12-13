package expo.modules.fokkousage

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

class FokkoUsageModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FokkoUsage")

    Function("hasUsageAccess") { UsageStore.hasUsageAccess(context) }

    /** 잠금 설정 저장(앱 재시작·접근성 서비스가 읽는 단일 원본) */
    Function("setConfig") { json: String -> BlockStore.setConfig(context, json) }
    Function("getConfig") { BlockStore.getConfig(context) }

    Function("isAccessibilityEnabled") {
      val me = ComponentName(context, FokkoBlockService::class.java).flattenToString()
      val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
      enabled.split(':').any { it.equals(me, ignoreCase = true) }
    }

    /** 항상 열려야 해서 잠글 수 없는 앱(전화·문자·설정·홈·시계 등) */
    Function("getEssentialPackages") { BlockStore.essentialPackages(context).toList() }

    /** 접근성 서비스가 마지막으로 살아 있던 시각(ms), 없으면 0 */
    Function("getServiceBeat") { BlockStore.lastBeat(context).toDouble() }

    Function("openAccessibilitySettings") {
      context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    Function("openUsageAccessSettings") {
      context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** 오늘 0시~지금: 화면 켜진 분, 통화 화면 분, Fokko 자신이 앞에 있던 분, 앱별 분(많이 쓴 순, 30개) */
    AsyncFunction("getToday") {
      val from = UsageStore.startOfDay(0)
      val now = System.currentTimeMillis()
      val (screen, call) = UsageStore.screenAndCallMinutes(context, from, now, live = true)
      val perApp = UsageStore.appForegroundMinutes(context, from, now)
      val pm = context.packageManager
      val homes = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)
        .map { it.activityInfo.packageName }.toSet()
      val apps = perApp.entries.filter { it.value >= 0.5 }.sortedByDescending { it.value }.take(30).map { (pkg, min) ->
        val info = try { pm.getApplicationInfo(pkg, 0) } catch (_: Exception) { null }
        mapOf(
          "packageName" to pkg,
          "label" to (if (pkg in homes) context.getString(R.string.home_screen_label) else info?.loadLabel(pm)?.toString() ?: pkg.substringAfterLast('.')),
          "minutes" to min
        )
      }
      mapOf(
        "screenOnMin" to screen,
        "callMin" to call,
        "selfMin" to (perApp[context.packageName] ?: 0.0),
        "apps" to apps
      )
    }

    /** 오늘 0시~지금 패키지별 앞에 떠 있던 분 (없는 앱은 0) */
    Function("getMinutesToday") { packages: List<String> ->
      val per = UsageStore.appForegroundMinutes(context, UsageStore.startOfDay(0), System.currentTimeMillis())
      packages.associateWith { per[it] ?: 0.0 }
    }

    /** 최근 n일(오늘 포함, 오래된 날부터) [화면 켜진 분 − 통화 분] */
    Function("getDailyScreen") { days: Int ->
      (days - 1 downTo 0).map { ago ->
        val from = UsageStore.startOfDay(ago)
        val to = if (ago == 0) System.currentTimeMillis() else UsageStore.startOfDay(ago - 1)
        val (s, k) = UsageStore.screenAndCallMinutes(context, from, to, live = ago == 0)
        maxOf(0.0, s - k)
      }
    }

    /** 주어진 구간들([시작ms, 끝ms]) 안에서 Fokko 자신이 앞에 있던 분 — 집중 중 Fokko 시간 빼기용 */
    Function("getSelfMinutesIn") { ranges: List<List<Double>> ->
      ranges.sumOf { r -> UsageStore.appForegroundMinutes(context, r[0].toLong(), r[1].toLong())[context.packageName] ?: 0.0 }
    }

    /** 구간마다 [화면 켜진 분 − 통화 분] — 취침 뒤 폰 사용(잠 지키기)용 */
    Function("getScreenMinutesIn") { ranges: List<List<Double>> ->
      val now = System.currentTimeMillis()
      ranges.map { r ->
        val to = r[1].toLong()
        val (s, k) = UsageStore.screenAndCallMinutes(context, r[0].toLong(), to, live = to >= now - 60_000)
        maxOf(0.0, s - k)
      }
    }

    /** 집중 중 알림 보류(방해 금지) */
    Function("hasDndAccess") { FocusDnd.granted(context) }
    Function("openDndAccessSettings") {
      context.startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    Function("setFocusDnd") { on: Boolean -> if (on) FocusDnd.start(context) else { FocusDnd.stop(context); false } }

    /** 잠금 화면 남은 시간 알림(endsAt ms). 끝/취소면 focusNoticeEnd */
    Function("focusNotice") { head: String, title: String, endsAt: Double -> FocusNotice.show(context, head, title, endsAt.toLong()) }
    Function("focusNoticeEnd") { FocusNotice.cancel(context) }

    /** 이어폰(유선·블루투스·USB)이 붙어 있는지 */
    Function("headphones") {
      val am = context.getSystemService(android.media.AudioManager::class.java)
      val kinds = setOf(
        android.media.AudioDeviceInfo.TYPE_WIRED_HEADSET, android.media.AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
        android.media.AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, android.media.AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
        android.media.AudioDeviceInfo.TYPE_USB_HEADSET, 26 /* TYPE_BLE_HEADSET */
      )
      am?.getDevices(android.media.AudioManager.GET_DEVICES_OUTPUTS)?.any { it.type in kinds } ?: false
    }

    /** 실행 가능한 앱 목록(아이콘 base64 PNG) — 공부 앱 고르기용 */
    AsyncFunction("getLaunchableApps") {
      val pm = context.packageManager
      pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        .filter { it.activityInfo.packageName != context.packageName }
        .distinctBy { it.activityInfo.packageName }
        .map { ri ->
          mapOf(
            "packageName" to ri.activityInfo.packageName,
            "label" to ri.loadLabel(pm).toString(),
            "icon" to iconBase64(ri.loadIcon(pm))
          )
        }
        .sortedBy { (it["label"] as String).lowercase() }
    }
  }

  private fun iconBase64(d: android.graphics.drawable.Drawable): String {
    val size = 96
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    d.setBounds(0, 0, size, size)
    d.draw(Canvas(bmp))
    val out = ByteArrayOutputStream()
    bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
    return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }
}
