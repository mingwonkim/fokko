#!/usr/bin/env bash
# 에뮬레이터 자동 시나리오: 잠금 시간·공부 앱 예외·집중 중 잠금·덮어 설치 뒤 유지·강제 종료 뒤 경고·배터리 제한
# 사용: android-scenarios.sh <apk> <결과폴더>
set -u
APK=$1; OUT=$2; PKG=com.olvis.fokko.dev
SVC="$PKG/expo.modules.fokkousage.FokkoBlockService"
mkdir -p "$OUT"; RES="$OUT/results.txt"; : > "$RES"
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }
pass() { echo "PASS $1" | tee -a "$RES"; }
fail() { echo "FAIL $1 — $2" | tee -a "$RES"; }
top() { adb shell dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity" ; }
launch() { local a; a=$(adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER "$1" | tail -1 | tr -d '\r'); adb shell am start -n "$a" >/dev/null; }
home() { adb shell input keyevent KEYCODE_HOME; sleep 1; }

# 잠글 앱·공부 앱 후보: 이미지에 깔린 것 중 런처에 뜨는 앱 2개
CANDS="com.android.chrome com.google.android.youtube com.google.android.apps.maps com.google.android.calendar com.google.android.apps.photos com.android.camera2 com.google.android.apps.messaging.notused org.chromium.webview_shell com.android.gallery3d com.google.android.documentsui"
APPS=()
for p in $CANDS; do
  adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER "$p" | tail -1 | grep -q / || continue
  home; launch "$p"; sleep 4
  top | grep -q "$p" && APPS+=("$p")   # 껍데기 앱(실행 안 됨)은 뺀다
  [ ${#APPS[@]} -ge 2 ] && break
done
home
LOCK=${APPS[0]:-}; STUDY=${APPS[1]:-}
echo "잠글 앱=$LOCK 공부 앱=$STUDY" | tee -a "$RES"
[ -z "$LOCK" ] || [ -z "$STUDY" ] && { fail setup "런처 앱 후보 부족"; exit 1; }

# 설정 쓰기(앱 멈춘 상태에서 prefs 파일 교체 → 접근성 다시 켬). $1=schedules 켬(true/false) $2=focusUntil(ms)
config() {
  local sched=$1 focus=$2
  local now; now=$(adb shell date +%s | tr -d '\r')000
  cat > /tmp/fb.json <<J
{"limitMin":0,"locked":["$LOCK","$STUDY"],"study":["$STUDY"],"peekUntil":0,"focusUntil":$focus,
 "nudges":{"appHopping":false,"videoSkipping":false,"shortsReels":false,"webtoon":false,"level":1,"webtoonEps":3,"webtoonGapMin":10},
 "schedules":[{"startMin":0,"endMin":1440,"enabled":$sched,"days":[0,1,2,3,4,5,6]}],
 "app":{"onboarded":true,"limitMin":0,"locked":["$LOCK","$STUDY"],"study":["$STUDY"],"schedules":[{"id":"ci","startMin":0,"endMin":1440,"on":$sched,"days":[0,1,2,3,4,5,6]}]}}
J
  python3 - <<'P'
import json, html
s=json.dumps(json.load(open('/tmp/fb.json')),ensure_ascii=False)
open('/tmp/fokko_block.xml','w').write("<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>\n<string name=\"config\">%s</string>\n</map>\n" % html.escape(s, quote=True))
P
  adb shell am force-stop $PKG
  adb push /tmp/fokko_block.xml /data/local/tmp/fokko_block.xml >/dev/null
  adb shell chmod 644 /data/local/tmp/fokko_block.xml
  adb shell run-as $PKG mkdir -p shared_prefs
  adb shell run-as $PKG cp /data/local/tmp/fokko_block.xml shared_prefs/fokko_block.xml
  enable_a11y
}
# 붙었는지: 설정에 켜져 있고 접근성 관리자에 실제로 연결됨(activity services 의 연결 기록은 끊긴 뒤에도 남아 못 믿음)
bound() { adb shell settings get secure enabled_accessibility_services | grep -q FokkoBlockService && adb shell dumpsys accessibility | grep -q "Bound services:.*Fokko"; }
enable_a11y() { # 켠 뒤 서비스가 실제로 붙어 3초 넘게 유지될 때까지(최대 20초) 기다림. 강제 종료 처리가 늦게 설정을 지우면 다시 켬
  local i ok=0
  sleep 2  # 강제 종료 뒤 시스템이 접근성 설정을 지우는 처리가 먼저 끝나게
  for i in $(seq 1 20); do
    adb shell settings get secure enabled_accessibility_services | grep -q FokkoBlockService || {
      adb shell settings put secure enabled_accessibility_services "$SVC"
      adb shell settings put secure accessibility_enabled 1; }
    sleep 1; if bound; then ok=$((ok+1)); [ $ok -ge 3 ] && break; else ok=0; fi
  done
  bound || echo "주의: 접근성 서비스가 20초 안에 안 붙음" | tee -a "$RES"
}
diag() { # 실패 때 원인 보기용: 접근성 상태·로그
  { adb shell settings get secure enabled_accessibility_services; adb shell dumpsys activity services $PKG | head -30
    adb logcat -d -t 400; } > "$OUT/$1-diag.txt" 2>&1
}
expect_blocked() { # $1=이름 $2=앱 — 20초 안에 Fokko 잠금 화면이 앞에 오면 통과
  home; launch "$2"; local t i
  for i in $(seq 1 20); do sleep 1; t=$(top); echo "$t" | grep -q "$PKG" && break; done
  shot "$1"
  echo "$t" | grep -q "$PKG" && pass "$1 (${i}초)" || { fail "$1" "20초 동안 안 잠김, 맨 앞: $t"; diag "$1"; }
}
expect_open() { # 8초 동안 계속 그 앱이 앞에 있으면 통과
  home; launch "$2"; local t i
  for i in $(seq 1 8); do sleep 1; t=$(top); echo "$t" | grep -q "$2" || break; done
  shot "$1"
  echo "$t" | grep -q "$2" && pass "$1" || { fail "$1" "맨 앞: $t"; diag "$1"; }
}

adb logcat -G 16M >/dev/null 2>&1; adb logcat -c
adb install -r -g "$APK" >/dev/null || { fail install "설치 실패"; exit 1; }
adb shell appops set $PKG GET_USAGE_STATS allow
adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0; adb shell settings put global animator_duration_scale 0

# 0. 대조군: 잠금 시간 끔·집중 없음 → 열려야 함
config false 0
expect_open 00-control-unlocked "$LOCK"
# 1. 잠금 시간 중 잠글 앱 → 잠금 화면
config true 0
expect_blocked 01-schedule-blocks "$LOCK"
# 2. 공부 앱은 잠글 앱 목록에 있어도 열림
expect_open 02-study-exempt "$STUDY"
# 3. 집중 중(잠금 시간 끔)에도 잠김
NOW=$(adb shell date +%s | tr -d '\r')
config false $(( (NOW + 600) * 1000 ))
expect_blocked 03-focus-blocks "$LOCK"
# 4. 덮어 설치 뒤 잠금 유지(잠금 시간 켬)
config true 0
adb install -r -g "$APK" >/dev/null
sleep 20  # 다시 붙고 15초 재확인 한 번 돌 시간
echo "덮어 설치 뒤 접근성: $(adb shell settings get secure enabled_accessibility_services) / 사용 정보 접근: $(adb shell appops get $PKG GET_USAGE_STATS)" | tee -a "$RES"
expect_blocked 04-reinstall-keeps-lock "$LOCK"
# 5. 배터리 제한(백그라운드 실행 막음)에서도 잠김
adb shell cmd appops set $PKG RUN_ANY_IN_BACKGROUND ignore
adb shell am force-stop $PKG; enable_a11y
expect_blocked 05-battery-restricted "$LOCK"
adb shell cmd appops set $PKG RUN_ANY_IN_BACKGROUND allow
# 6. 강제 종료 → 홈에 경고 카드
adb shell am force-stop $PKG; sleep 2
echo "a11y after force-stop: $(adb shell settings get secure enabled_accessibility_services)" | tee -a "$RES"
adb logcat -c
home; launch $PKG; sleep 8
top | grep -q "$PKG" || { echo "Fokko 첫 실행 뒤 앞에 없음(튕김?) → 한 번 더 실행" | tee -a "$RES"; diag 06-launch; launch $PKG; sleep 8; }
shot 06-force-stop-home
for k in 1 2 3; do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 && adb pull /sdcard/u.xml "$OUT/06-ui.xml" >/dev/null 2>&1 && grep -q "$PKG" "$OUT/06-ui.xml" && break; sleep 2; done
if grep -qE "꺼져 있어|멈춰 있어" "$OUT/06-ui.xml"; then pass 06-force-stop-warning
elif adb shell settings get secure enabled_accessibility_services | grep -q FokkoBlockService; then
  echo "강제 종료 뒤에도 접근성 켜짐 유지 → 경고 대신 잠금이 계속 되는지 확인" | tee -a "$RES"; config true 0; expect_blocked 06-force-stop-still-locks "$LOCK"
elif [ ! -s "$OUT/06-ui.xml" ] && top | grep -q "$PKG"; then echo "CHECK 06-force-stop-warning — Fokko 는 앞에 있으나 화면 글자 읽기(UI 덤프) 실패, 06-force-stop-home.png 로 확인" | tee -a "$RES"
elif ! grep -q "$PKG" "$OUT/06-ui.xml" 2>/dev/null; then fail 06-force-stop-warning "Fokko 화면이 안 뜸(튕김 — 06-launch-diag.txt)"
else fail 06-force-stop-warning "접근성 꺼졌는데 경고 문구 없음"; fi
grep -E "Fatal signal|FATAL EXCEPTION" "$OUT/06-launch-diag.txt" 2>/dev/null | grep -q . && echo "앱 튕김 기록 있음(06-launch-diag.txt)" | tee -a "$RES"

adb logcat -d -t 2000 > "$OUT/logcat.txt" 2>/dev/null
echo "---"; cat "$RES"
! grep -q '^FAIL' "$RES"
