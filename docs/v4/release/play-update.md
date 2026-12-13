# Fokko 2.0.0 — 기존 앱 업데이트로 출시 (Play 중심, iOS 목록 포함)

작성 2026-12-13. 새 Fokko(Expo, `phone/`)를 새 앱이 아니라 **기존 Fokko 업데이트**로 낸다.

| | Android | iOS |
|---|---|---|
| 패키지·번들 | `com.looinlabs.fokko` (Play 앱 ID 4973085224620341233) | `com.looinlabs.focusone` (ASC 6821653231) |
| 기존 마지막 | 1.1.1, versionCode 10 (Flutter) | 1.1.1, 빌드 10 (Flutter) |
| 이번 | **2.0.0, versionCode 20** | **2.0.0, 빌드 20** |
| 서명 | 기존 업로드 키 `~/.config/focusone/upload-keystore.jks` (alias `upload`) | 기존 배포 인증서 + App Store 프로파일 |

Play 프로덕션 액세스: **이미 부여됨**(대시보드 "앱에 Google Play 프로덕션 액세스 권한이 부여되었습니다", 2026-12-13 확인, `production-access-granted.jpg`). 설문 제출 필요 없음.

## 1. 서명 설정 (끝남)

- `phone/plugins/withReleaseSigning.js` (옛 `withDevReleaseSigning.js`): `~/.config/<keyDir>/key.properties` 가 있으면 release 를 그 키로 서명.
  - 출시(`APP_VARIANT` 없음) → `focusone` 키, 시험(`APP_VARIANT=dev`) → `fokko-dev` 키. `app.config.ts` 에서 고름.
  - 키 파일이 없으면 debug 키로 **조용히** 서명된다 → 업로드 전 반드시 `keytool -printcert -jarfile` 확인.
- 키·비밀번호는 저장소 밖(`~/.config/`). 저장소에는 경로만.
- 2026-12-13 시험 빌드 결과(파스텔 커밋 전 작업 트리):
  - `npx expo prebuild -p android --clean --no-install` → `./gradlew bundleRelease -PreactNativeArchitectures=arm64-v8a` 성공(11분 45초, AAB 69MB).
  - AAB 서명 SHA256 `0C:5D:42:17:29:92:F0:93:F7:8B:E4:32:3E:AF:47:0E:F3:47:C3:A1:E8:12:D7:E9:B4:AF:00:71:23:13:A9:19` = focusone 키 **일치**.
  - 안 라이브러리는 `arm64-v8a` 만(규칙대로). 32비트 전용 옛 폰(armeabi-v7a)은 업데이트를 못 받는다 → 아래 결정 4.
  - 빌드 폴더(`phone/android`)는 지움.
- 빌드 명령(맥): `cd phone && npx expo prebuild -p android --clean --no-install && cd android && ANDROID_HOME=~/Library/Android/sdk JAVA_HOME=/opt/homebrew/opt/openjdk@17 ./gradlew bundleRelease -PreactNativeArchitectures=arm64-v8a`

## 2. Android 권한 차이 (Flutter 1.1.x → Expo 2.0.0)

기존: `android/app/src/main/AndroidManifest.xml` + 플러그인 매니페스트(flutter_local_notifications 등)로 추정. 새것: 시험 빌드의 합쳐진 매니페스트(실측).

| 권한·구성 | 1.1.x | 2.0.0 | Play 신고 | 비고 |
|---|---|---|---|---|
| 접근성 서비스 | 있음 (`FocusLockAccessibility`, 창 바뀜만, **화면 내용 안 읽음**) | 있음 (`FokkoBlockService`, 창 바뀜+**내용 바뀜, 화면 내용 읽음** `canRetrieveWindowContent=true`) | **다시 신고** (앱 콘텐츠 → 민감한 앱 권한 → 접근성 API) | 용도가 "집중 중 잠금" → "집중 잠금·하루 한계·잠금 시간·쇼츠/웹툰 개입"으로 넓어짐. **새 공개 영상 필요** |
| `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_MEDIA_PLAYBACK` | 없음 | 있음 (expo-audio, 집중 소리 화면 꺼짐 재생) | **신고** (앱 콘텐츠 → 포그라운드 서비스 권한 → 미디어 재생) | Play 양식이 **영상 링크**를 요구한다 → 새 영상 필요 |
| `PACKAGE_USAGE_STATS` (사용 기록 접근) | 없음 | 있음 | 별도 양식 없음. 데이터 보안·설명 문구 반영 | 앱별 사용 시간은 기기 밖으로 안 나감 |
| `ACCESS_NOTIFICATION_POLICY` (방해 금지) | 없음 | 있음 | 없음 | 집중 중 알림 보류 |
| `POST_NOTIFICATIONS` | 있음 | 있음 | 없음 | |
| `RECEIVE_BOOT_COMPLETED`·`WAKE_LOCK`·`c2dm RECEIVE`·`ACCESS_NETWORK_STATE`·배지 권한들 | 없음 | 있음 (expo-notifications·Firebase 묶음) | 없음 | 원격 푸시는 안 씀. 출시 iOS 는 `withNoPush` 로 뺌, Android 는 남아 있음(신고 대상 아님) |
| `INTERNET`·`VIBRATE` | 있음 | 있음 | 없음 | |
| `MODIFY_AUDIO_SETTINGS` | 없음 | 있음 | 없음 | expo-audio |
| `SYSTEM_ALERT_WINDOW` (다른 앱 위에 그리기) | 없음 | Expo 템플릿 기본값으로 들어옴 → **`blockedPermissions` 로 뺌** | 없음 | 코드에서 안 씀(PRD 8장). 다음 빌드부터 빠짐 |
| `com.android.vending.BILLING` | 없음 | 결제(expo-iap) 커밋 들어오면 생김 | 없음 | 앱 안 결제 상품 활성 확인 필요 |
| 카카오 공유·`com.kakao.talk` 조회 | 있음 | 없음 | — | 친구·공유 기능 뺌 |

### 2-1. 접근성 선언문 초안 (Play Console → 앱 콘텐츠 → 접근성 API)

- 기능 설명: "Fokko는 사용자가 직접 고른 앱을 집중 시간·잠금 시간·하루 사용 한도 동안 잠그기 위해 접근성 서비스로 지금 앞에 열린 앱의 패키지 이름을 확인합니다. 사용자가 '말려 주기'를 켠 경우에만, 유튜브 쇼츠·인스타 릴스·웹툰 연속 보기를 알아보려고 그 앱 화면의 요소 이름을 읽습니다. 읽은 내용은 저장하거나 기기 밖으로 보내지 않습니다."
- 핵심 기능인 이유: "앱 잠금과 무의식적 사용을 말리는 것이 Fokko의 주 기능이며, 다른 Android API로는 지금 열린 앱과 쇼츠 화면을 바로 알 수 없습니다."
- 앱 안 공개 고지(명시적 공개): 접근성 켜기 전에 위 내용을 보여 주고 '동의하고 켜기' / '나중에' 버튼. 현재 앱의 고지 화면(`docs/v4/screens/android/h0`)이 말리는 기능(화면 내용 읽기)까지 말하는지 출시 빌드에서 다시 확인.
- **영상(최종, a71438a 고지 보강 빌드, 144초, 링크 공개)**: https://drive.google.com/file/d/16qcPsfvGHR8jqu9_3NPELXcrKsdAj9FD/view (`fokko-accessibility-disclosure-2.0.1.mp4`). 옛 `-2.0.mp4`(보강 전, ID 1glZq3M1…)는 비공개로 둠. 흐름: 첫 화면 → 사용 정보 '나중에' → 접근성 고지 → 허용하러 가기 → 설정 Fokko 앱 잠금(시스템 설명 문구) → 켜기·허용 → '허용됐어요' → 잠글 앱(유튜브) → 말려 주기 고지('켜면 화면을 조금 읽어요·본 내용은 남기지 않아요') 켜기 → 집중 시작 → 유튜브 열면 Fokko 화면. 원래 계획: 고지 화면 → '동의하고 켜기' → 시스템 접근성 설정에서 Fokko 켜기 → 잠근 앱 열면 Fokko 가림막 → (말려 주기 켠 상태) 쇼츠 넘기면 말리는 카드. 30~60초, Drive 링크 공개. 옛 영상(`fokko-accessibility-disclosure.mp4`)은 옛 화면·옛 용도라 못 씀.

### 2-2. 포그라운드 서비스(미디어 재생) 초안

- 기능: "집중 타이머 동안 사용자가 고른 숲·비·바다 같은 집중 소리를 화면이 꺼져도 계속 재생합니다."
- 미루면 생기는 일: "소리가 끊겨 집중이 깨집니다. 사용자가 시작한 재생이라 바로 실행되어야 합니다."
- 영상(2026-12-13 찍음, 46초, 링크 공개): https://drive.google.com/file/d/14-owyt6zSO8BcCZqMfFg0UQ2Rk7Cd7Yy/view (`fokko-foreground-media-playback-2.0.mp4`) — 집중 중 장면과 소리 시트에서 바다·소리 고름 → 홈으로 → 알림 창의 '바다 해변 · Fokko 집중 중' 재생 조작 → 화면 끄고 켬. 에뮬레이터 녹화라 소리는 영상에 안 들어감.

### 2-3. 데이터 보안(Data safety) 갱신

- 1.1.x 는 랭킹용 익명 ID·닉네임·집중 분을 Supabase 로 보냈다 → 2.0.0 은 **서버로 보내는 것 없음**(코드에 서버 호출 없음, 약관·개인정보 링크만). 결제는 Google Play 결제가 처리.
- 갱신: "수집 데이터 없음"으로 바꿀 수 있는지 결제 들어온 뒤 다시 확인(구매 정보는 Google 이 처리 → 개발자 수집 아님). 앱 사용 기록·앱 목록은 기기 안에서만 처리 = 수집 아님.

- a71438a: 온보딩 접근성 단계 자체에 고지 보강 — 열린 앱 이름 확인 + (말려 주기 켜면) 쇼츠·릴스·회차 화면인지 화면 내용 일부 읽음, 저장·폰 밖 전송 안 함, 버튼 '동의하고 켜러 가기'.

## 3. 기존 사용자 영향

| 항목 | 영향 | 대응 |
|---|---|---|
| 집중 기록·레벨·칭호·도감·꾸미기 | **옮기지 않음** — 새 앱은 Flutter 저장 파일을 읽지 않는다(PRD 11장 6단계 미구현). 업데이트하면 처음부터 | 출시 노트에 한 줄 고지, 또는 이전 기능을 먼저 만들지 결정(아래 결정 1) |
| 랭킹·리그·친구·카카오 초대 | **없어짐**(혼자 쓰는 앱, 12/12 결정). 서버 익명 계정·닉네임은 남는다 | Supabase 데이터 정리 시점 결정, 개인정보처리방침에서 랭킹 항목 빼기 |
| 친구 4종(새싹사슴·달토끼·물결고래·라떼멍) | 새 캐릭터(토끼)로 바뀜 | 출시 노트 |
| 앱 잠금 | 다시 켜야 함 — 새 접근성 서비스 이름이라 기존 허용이 이어지지 않음. 사용 기록 접근도 새로 허용 | 온보딩이 안내 |
| 집중 소리 16개 | 그대로 | — |
| 새 기능 | 하루 한도·잠금 시간·공부 앱 제외·말려 주기·숨 고르기·통계, Fokko 플러스(유료) | 설명·스크린샷 |
| 32비트 전용 폰 | 업데이트 못 받음(arm64 만) | 결정 4 |
| 데스크탑·브라우저 확장 | 영향 없음(Flutter 그대로) | — |

## 4. 스토어 등록정보 갱신 항목 (Play·App Store 공통)

현재 문구 원본: `docs/mobile/store.md`.
- 짧은 설명·부제: "딱 하나만, 친구들과 끝까지" → '친구들과' 빼기, 집중+화면 시간으로.
- 긴 설명: "친구 모으기와 꾸미기"(옛 친구 4종)·"기록과 랭킹"(닉네임 랭킹) 문단 삭제, 하루 한도·잠금 시간·공부 앱·말려 주기(Android 전용 표시)·플러스 추가.
- 스크린샷·그래픽 이미지: 전부 새 화면(파스텔)으로.
- 앱 이름 "Fokko: ADHD 집중 타이머 & 앱 잠금" — 유지 가능, 화면 시간 키워드 넣을지 결정.
- 개인정보처리방침(olv.is/fokko/privacy): 랭킹 서버 항목 삭제, 사용 기록·접근성 처리(기기 안) 추가, 결제 추가.
- 콘텐츠 등급 설문: 사용자 상호작용(랭킹 닉네임) 없어짐 → 다시 답하기, 앱 안 구매 '예'.
- 출시 노트 초안(한국어): "Fokko가 새로워졌어요. 집중 타이머에 하루 폰 사용 한도·잠금 시간·공부 앱 예외가 더해졌고, 새 토끼 친구가 함께해요. 랭킹·친구 기능은 빠졌고, 이전 기록은 옮겨지지 않아요."
- (en-US 등 기존 언어도 같은 뜻으로.)

## 5. iOS — 같은 번들 `com.looinlabs.focusone` 업데이트에 필요한 것

포털 현황(ASC API 조회, 2026-12-13):

| 번들 ID | 지금 | 2.0.0 에서 |
|---|---|---|
| `com.looinlabs.focusone` | Family Controls(개발·**배포**)·App Groups·IAP | 그대로 + 키체인 공유(팀 접두어, 따로 신청 불필요) |
| `com.looinlabs.focusone.FocusMonitor` | Family Controls(개발·**배포**)·App Groups | 감시 확장으로 재사용(3258684) |
| `com.looinlabs.focusone.ActivityReport` | **없음** | 새로 만들기 + Family Controls **Distribution 신청** + App Groups |
| `com.looinlabs.focusone.ShieldAction` | **없음** | 새로 만들기 + Family Controls **Distribution 신청** + App Groups |
| `com.looinlabs.focusone.ShieldConfiguration` | **없음** | 새로 만들기 + Family Controls **Distribution 신청** + App Groups |
| `com.looinlabs.focusone.safari` | **없음** | 새로 만들기(Family Controls 불필요), 키체인 공유 |
| `com.looinlabs.focusone.BreakActivity` | 있음 | 안 씀(그대로 둠) |

- App Group: `group.com.looinlabs.focusone` (이미 있음) → 새 확장 3개에 연결(포털 Identifiers 편집에서만 가능, API 불가).
- Family Controls Distribution 신청: 확장 3개(ActivityReport·ShieldAction·ShieldConfiguration). 승인까지 며칠~몇 주 → **iOS 일정의 병목**. 승인 전엔 이 확장들이 든 빌드를 App Store 에 못 낸다.
- 프로파일(App Store): 기존 3개(Fokko AppStore·FocusMonitor·BreakActivity, 2027-10 만료) + 새로 4개(ActivityReport·ShieldAction·ShieldConfiguration·safari). App Group·Family Controls 켠 뒤 만들어야 권한이 들어간다.
- 빌드 번호 20(기존 마지막 10). 앱 안 구매(플러스) 상품 ASC 등록·심사 첨부.
- 실제 제출은 iOS 출시 일꾼 범위(todo "App Store 2.0.0 업데이트 제출").

## 6. 주인님이 정할 것

1. **기존 기록 이전**: 이전 없이 낼지(출시 노트에 고지), 아니면 Flutter 기록 읽어 오기를 먼저 만들지.
2. **새 영상 2개**(접근성 공개, 포그라운드 서비스 미디어 재생) — Play 신고에 필요. 갤럭시 실기기(또는 에뮬레이터) 화면 녹화로 찍어도 될지.
3. 랭킹 서버(Supabase) 익명 계정·닉네임 데이터를 언제 지울지.
4. arm64 만 낼지(규칙), 32비트(armeabi-v7a) 폰도 넣을지 — 넣으면 AAB 가 커지고 규칙 예외.
