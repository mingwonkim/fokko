# 챌린지 참여권 — 스토어 등록 값·심사 문구 (준비만, 콘솔 등록은 주인님이 다시 맡기면)

상품 ID(두 스토어 공통): `com.looinlabs.fokko.plus.challenge` — 앱 코드 `phone/src/domain/plus.ts` `PLUS_PRODUCTS.challenge`와 같아야 한다.

## Play Console (먼저 출시)
- 종류: **일회성 상품(인앱 상품)**, 소모성으로 처리(앱이 연속이 끝날 때 소모 — `consumeChallenge`).
- 가격: **₩4,900** (다른 나라는 Play 환산).
- 이름: `플러스 최소 2주 + 챌린지`
- 설명(80자 안): `플러스 최소 2주 보장. 주간 챌린지에 성공하면 추가 결제 없이 계속 이어져요. 자동 결제 없음.`
- 출시 노트 한 줄: `새 기능: 챌린지 참여권 — 4,900원 한 번, 최소 2주 보장, 성공하면 추가 결제 없이 계속.`

## App Store Connect (아이폰은 실기기 시험 뒤)
- 종류: **비갱신 구독(Non-Renewing Subscription)**, 참조 이름 `Plus Challenge 1 Week`.
- 가격: ₩4,900 (가격 등급 맞춤, 174개국 같은 등급 — 중국 가격 빠지면 MISSING_METADATA).
- 현지화(한국어) 표시 이름: `플러스 최소 2주 + 챌린지` / 설명: `최소 2주 보장, 성공하면 추가 결제 없이 계속`
- 현지화(영어) 표시 이름: `Plus 2+ Weeks + Challenge` / 설명: `At least 2 weeks of Plus with a weekly challenge`
- 심사 캡처: `docs/v6/plus-week/app/1-paywall.png`(참여권 카드 선택 상태)
- **심사 메모(Review Notes)**:
  > This is a non-renewing subscription that gives at least 2 weeks of Fokko Plus (the user starts with one "miss pass" that automatically covers one failed week) and joins a personal weekly challenge (reduce screen time vs. the user's own previous week average + complete daily focus missions). If the user succeeds, the app itself extends Plus for the next week at no charge; no further payment is ever taken and nothing auto-renews. The reward is only continued access to the same in-app features (no cash value, no competition with other users). If the user fails a week with no miss pass left, Plus ends when that week ends. Purchases are available on all devices with the same Apple ID via StoreKit 2 current entitlements; challenge progress is stored on our server keyed by the transaction ID.

## 앱 안 문구(심사용 점검)
- 결제 화면 카드 배지: `최소 2주 보장`, 카드 줄: `한 번 · 성공하면 추가 결제 없이 계속`
- 결제 화면 청구 줄: `₩4,900 한 번 결제 · 플러스 최소 2주 · 자동 결제 없음`
- 작은 글씨: `처음 받는 실패 방어권 1개 덕분에 1주차에 실패해도 2주차까지 써요. 매주 챌린지에 성공하면 다음 1주가 추가 결제 없이 이어지고, 방어권 없이 실패하면 그 주가 끝날 때 플러스도 끝나요. 다시 결제되지 않아요.`
- 쓰지 않는 말: 상금·당첨·경품·환급·'무료'(→ '추가 결제 없이'), 사용 시간·집중력이 좋아진다는 효과 약속. '참여·참여권'은 앱 안에서만.
