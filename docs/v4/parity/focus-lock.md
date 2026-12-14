# 집중 중 앱 잠금 — 옛 Fokko 와 새 앱 비교

주인님 결정(12/15): **집중하는 동안 대부분의 앱을 잠근다.** 사용자가 몇 개만 골라 열어 둘 수 있다(허용 목록). 공부 앱·기본 앱은 늘 열림. 끄는 스위치 있음. 무료.

## 1. 옛 Fokko (Flutter, 저장소 루트 `lib/`·`ios/`·`android/`)

| 항목 | 옛 동작 | 근거 |
|---|---|---|
| 무엇을 막나 | 사용자가 고른 앱만 ("고른 앱만 집중하는 동안 막아요") | `lib/mobile/lock/lock_page.dart` |
| iOS 고르기 | FamilyActivityPicker, 제목 "집중 중 잠글 앱" | `ios/Runner/FocusLock.swift` |
| iOS 잠그기 | ManagedSettingsStore 에 고른 앱 shield, DeviceActivity 로 끝나면 풀기 | `FocusLock.swift`, `ios/FocusMonitor/` |
| iOS 잠금 화면 | 시스템 기본 shield(따로 꾸미지 않음) | ShieldConfiguration 확장 없음 |
| 언제 | iOS 는 15분 이상 집중에만(DeviceActivity 최소 15분), Android 는 모든 집중 | `lib/services/focus_lock_service.dart` |
| Android | 접근성 서비스가 고른 앱이 앞에 오면 Fokko 로 되돌림 | `FocusLockAccessibility.kt`, `FocusLockStore.kt` |
| 예외 문구 | "전화·문자 같은 기본 앱은 그대로 쓸 수 있어요" | `lock_page.dart` |
| 풀림 | 집중 끝·그만두기 즉시 | `focus_lock_service.dart` |

## 2. 새 앱 (`phone/`)

| 항목 | 새 동작 | 위치 |
|---|---|---|
| 스위치 | 잠금 탭 › 집중하는 동안 › "대부분의 앱 잠그기" (기본 켜짐) | `src/app/(tabs)/lock.tsx`, `settings.focusLockAll` |
| 허용 목록 | "집중 중에도 열어 둘 앱" — iOS 는 시스템 고르기, Android 는 설치 앱 목록 | `src/app/focus-allow.tsx`, `ios-pick.tsx` (`focusAllow`) |
| iOS 잠그기 | `enableBlockAllMode` = 모든 카테고리 shield(except 허용 목록). 허용 목록·공부 앱은 whitelist 로 추가 | `src/data/screentime.ios.ts` `apply()` |
| iOS 풀림 | 집중 끝·그만두기 → `syncLocks` 가 `disableBlockAllMode`. 앱이 꺼져 있어도 집중 끝 시각에 모니터 확장이 `disableBlockAllMode`·`clearWhitelistAndUpdateBlock` 실행 | 같은 곳, 모니터 end actions |
| iOS 잠금 화면 | 기존 Fokko shield 그대로 ("지금은 닫아 둘게 / 할 일 하나만 하고 오자.") | `shields()` |
| iOS 기본 앱 | 전화 등 iOS 가 늘 허용하는 앱은 시스템이 열어 둠 | Screen Time 동작 |
| Android | 접근성 서비스: 집중 중이면 허용 목록·공부 앱·필수 앱(전화·문자·연락처·설정·홈·시계)·아이콘 없는 시스템 화면(키보드·알림창)을 뺀 모든 앱 → `limit-reached?reason=focus` | `BlockStore.kt` `blockReason` |
| 잠글 앱과 겹치면 | "잠글 앱"으로 고른 앱은 허용 목록에 있어도 집중 중 잠김(iOS shield 가 따로 걸려 같은 결과) | 같음 |
| 무료 | 무료. 무료 "잠글 앱 3개" 제한은 평소 상시 잠금에만 적용 | — |
| 스위치 끔 | 옛 방식: "잠글 앱"만 잠김 | — |

## 3. 옛 것과 달라진 점
- 고른 앱만 → 대부분 잠금 + 열어 둘 앱 고르기 (주인님 결정).
- iOS 도 15분 미만 집중에 잠근다. 앱이 살아 있으면 끝·그만두기에 바로 풀고, 시스템 예약 풀기는 최소 15분 구간이라, 앱이 완전히 꺼진 채 15분보다 짧은 집중이 끝나면 시작 15분 뒤나 앱을 다시 열 때 중 먼저 오는 때에 풀린다(기존 잠글 앱과 같은 동작).
