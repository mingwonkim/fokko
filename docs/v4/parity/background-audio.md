# 화면이 꺼져도 집중 소리 유지 — 옛 Fokko와 새 Fokko 비교 (2026-12-15)

주인님: 80ceb7f 뒤 개발판에서도 "사용 중에 화면 꺼지면 소리가 끊긴다. 옛 Fokko는 안 그랬다."

## 1. 줄 단위 비교

| 항목 | 옛 Fokko (Flutter, `lib/services/mobile_sound_service.dart`) | 새 Fokko (Expo, `phone/src/audio/ambient.ts`) |
|---|---|---|
| 플레이어 | just_audio `AudioPlayer` (iOS AVQueuePlayer, Android ExoPlayer) + `LoopMode.one` | expo-audio `createAudioPlayer` (iOS AVQueuePlayer 반복 항목 끼워 넣기, Android ExoPlayer) + `loop = true` |
| iOS 세션 범주 | `playback` + `mixWithOthers` (앱 시작 때 한 번, `AudioSession.configure`) | `playback` + `mixWithOthers` (모듈 읽을 때 `setAudioModeAsync({ playsInSilentMode, shouldPlayInBackground, interruptionMode: 'mixWithOthers' })`) |
| iOS 백그라운드 모드 | `ios/Runner/Info.plist` UIBackgroundModes = audio | prebuild 결과 `ios/FokkoDev/Info.plist` UIBackgroundModes = audio (expo-audio 플러그인 `enableBackgroundPlayback: true`) |
| 세션 켜기 | just_audio 가 play 때 `setActive(true)` | expo-audio 가 play 때 `setActive(true)`, `keepAudioSessionActive: true` 로 멈춰도 안 내림 |
| 백그라운드 진입 | 아무것도 안 함 | expo-audio `OnAppEntersBackground`: `shouldPlayInBackground` 가 false 면 전부 멈춤(우리는 true) |
| 끊김(전화·Siri·알람) 뒤 | **끝나면 무조건 다시 play()** (iOS 가 '재개해도 됨'을 안 줄 때가 있어서 — 옛 실사용 10/15) | expo-audio 는 `.shouldResume` 이 있을 때만 다시 틂. 없으면 멈춘 채 → 앱으로 돌아와야 `AppState active` 에서 다시 틂 |
| 이어폰 빠짐 | 무음으로 계속 틀고, 다시 끼면 살림 | expo-audio 가 `oldDeviceUnavailable` 에서 전부 멈춤 → 우리 `onStatus` 가 무음으로 다시 틂, 2초마다 이어폰 확인 |
| Android 백그라운드 | 서비스·웨이크락 없음(just_audio 기본). 화면이 꺼져도 앱 프로세스가 살아 있어 계속 | `doNotMix` + `setActiveForLockScreen(true)` → expo-audio 미디어 재생 포그라운드 서비스(잠금 화면 재생 알림) |
| Android 오디오 포커스 | `gainTransientMayDuck` | `doNotMix` = AUDIOFOCUS_GAIN |

## 2. 확인 방법
- prebuild 결과: `APP_VARIANT=dev npx expo prebuild -p ios --clean` 뒤 `/usr/libexec/PlistBuddy -c "Print :UIBackgroundModes" ios/FokkoDev/Info.plist` → `audio` 가 있어야 한다.
- 실기기 기록: 개발판(`com.olvis.fokko.dev`)만 `Documents/audio-log.txt` 에 앱 상태(active/background)·재생 상태가 바뀔 때와 16초마다 맥박(`beat playing=… t=… app=…`)을 적는다. 꺼내기:
  `xcrun devicectl device copy from --device <id> --domain-type appDataContainer --domain-identifier com.olvis.fokko.dev --source Documents/audio-log.txt --destination <파일>`
  - 화면이 꺼진 뒤에도 `beat playing=true app=background` 가 이어지고 `t` 가 늘면 소리가 나는 중.
  - 맥박이 끊기면 iOS 가 앱을 재웠다(소리가 멈춰서 재운 것).
  - `status playing=false` 가 먼저 찍히면 그 시각에 무엇이 멈췄는지 본다.

## 3. 원인 (코드로 확정된 것 / 실기기로 확인할 것)

**코드로 확정된 차이 → 고침(12/15)**
1. 끊김 뒤 재개: expo-audio(`AudioModule.swift handleInterruptionEnded`)는 iOS 가 `.shouldResume` 을 줄 때만 다시 튼다. 옛 Fokko 는 끝나면 늘 `play()`. 에어팟을 낀 채 화면이 잠겨 있으면 Siri 가 알림을 읽어 주는 동안(알림 읽어 주기) 같은 짧은 끊김이 생기고, 이때 재개 허락이 빠지면 소리가 멈춘 채 앱이 잠든다.
   → 네이티브(`modules/fokko-ios` `audioInterruptionEnded` 이벤트)로 끊김 끝을 JS 에 알리고, `ambient.ts resume()` 이 다시 튼다. 끊김 중(`audioInterrupted()`)에는 건드리지 않는다.
2. 에어팟 경로가 잠깐 끊겼다 다시 붙음: expo-audio 는 `oldDeviceUnavailable` 에서 멈춘다. 예전 우리 코드는 "이어폰이 지금 없을 때"만 무음으로 다시 틀어서, 우리 코드가 확인할 때 에어팟이 이미 다시 붙어 있으면 멈춘 채로 남았다.
   → `resume()` 이 멈춤 상태를 볼 때마다(상태 알림·2초 확인) 다시 튼다. 이어폰이 빠졌으면 무음으로(옛 Fokko 와 같음).
3. Android 는 잠금 화면 알림의 일시정지 단추를 존중해 이어폰 빠짐만 무음으로 이어 간다.

**진단 기록 결함(12/15 고침)**: 앱을 새로 켤 때마다 `audio-log.txt` 를 빈 것으로 덮어써, 시험 뒤 앱이 다시 켜지면 기록이 사라졌다 → 이어 쓰기. 네이티브 기록 `audio-native-log.txt`(끊김 시작·끝과 재개 허락 여부·경로 변경 이유·화면 잠김)를 따로 덧붙인다(JS 가 멈춰도 남음).
- 원격 확인(12/15 01:00): `fokko://dev-sound`(개발판만, 숲 소리 30초)로 두 기록이 앱 재실행 뒤에도 이어지고, 앱이 백그라운드로 가도 `beat playing=true app=background` 가 찍히는 것 확인. 끈 뒤 다시 틀지 않음 확인.

**남은 확인**: 주인님 에어팟·화면 끔 재시험 → 두 기록에서 멈춘 시각의 `interruption … shouldResume=` / `route reason=` 과 `resume …` 줄로 실제 원인과 수정이 통했는지 확정.
