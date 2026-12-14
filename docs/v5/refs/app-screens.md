# v5 Mobbin 레퍼런스 (2026-12-15) — 화면마다 주 1 + 보조 2

원칙: 레이아웃·위계·컴포넌트 수치만 가져온다. 캐릭터·로고·문구·고유색은 베끼지 않는다. 검색 쿼리 7회(귀여운 캐릭터 습관 홈, Finch 홈, 집중 타이머 실행, Finch 목표·진행, Duolingo 연속, Finch Plus, Finch 설정).

## 홈(오늘)
- 주: Finch 홈 — https://mobbin.com/screens/cca89013-d652-4235-a629-f9a8c61cadcd
  - 캐릭터가 사는 '방' 일러스트가 화면 위 40%, 바로 아래 말풍선 한 줄, 그 아래 진행 막대 1개 → 목록. **주인공 동작이 일러스트 바로 아래**.
  - 버튼·칸은 아래 두께(2~4pt)가 있는 통통한 모양, 그림자 없음.
- 보조: Finch 목표 상세 시트(Skip / Start / Snooze 3개 큰 둥근 버튼, 가운데 Start 가 가장 큼) — https://mobbin.com/screens/fee8ee54-08e3-4e45-86ba-2a3792cda533
- 보조: Atoms 시작 화면(가운데 큰 조약돌 모양 한 개 = 주인공) — https://mobbin.com/screens/ec9c85af-7a23-4bbb-b77c-3b5231f33a83

## 집중 중
- 주: Atoms 집중 — https://mobbin.com/screens/346ed8ec-4903-4d73-a977-3be3d8f40566 (둥근 조약돌 면 안에 큰 숫자, 아래 일시정지·끝 두 버튼 나란히)
- 보조: WHOOP 호흡 — https://mobbin.com/screens/2b556fce-4fd5-4267-abe9-d1c7409595d3 (점선 바깥 원 + 안쪽 진행)
- 보조: Open 타이머 — https://mobbin.com/screens/1c76614e-d60e-4e2f-a515-d2c62d2a186a (군더더기 없는 여백, 위 왼쪽 작은 라벨)

## 집중 끝 / 연속
- 주: Duolingo 연속 — https://mobbin.com/screens/f6675d16-c6b5-4847-aa9f-fb66a2d61e88 (말풍선 → 캐릭터 → 큰 숫자 → 요일 도장 줄 → 아래 버튼 1개)
- 보조: Finch Plus 미리보기(캐릭터 뒤 빛줄기, 흰 버튼 1개) — https://mobbin.com/screens/fbfb220d-665b-4d16-985b-767d65e398a4
- 보조: Duolingo 연속 달력(목표 줄에 단계 도장) — https://mobbin.com/screens/fbef2d10-7767-41e4-8a9f-825e022ead13

## 기록
- 주: Duolingo 연속 달력 — https://mobbin.com/screens/fbef2d10-7767-41e4-8a9f-825e022ead13 (섹션 제목은 칸 밖 굵은 글씨, 칸은 얇은 테두리 하나)
- 보조: Finch 프로필(바인더 고리·우표 소품으로 '수첩' 느낌) — https://mobbin.com/screens/ef6def48-4a50-4003-84c7-df80f8e8f0a3
- 보조: Finch 지난 날 목록(위 요일 줄, 끝낸 일 취소선+체크 도장) — https://mobbin.com/screens/e8ec9fce-b079-4636-8d45-01795e9084e8

## 할 일
- 주: Finch 오늘 목표 목록 — https://mobbin.com/screens/e8ec9fce-b079-4636-8d45-01795e9084e8 (행 = 왼쪽 그림 동그라미 + 굵은 제목 + 작은 반복 표시, 끝낸 일은 흐림+취소선)
- 보조: Finch 내 목표 — https://mobbin.com/screens/fa18d174-6e7d-495e-a08e-bdd98d13d584
- 보조: Finch 홈 목록의 오른쪽 체크 버튼(아래 두께 있는 정사각) — https://mobbin.com/screens/f4a915f9-425c-45c9-9d34-7da294122379

## 설정 / 플러스
- 주: Finch 알림 설정 — https://mobbin.com/screens/fe843928-3466-49b8-ac6b-b4a11f841dc1 (작은 대문자 섹션 라벨 + 흰 묶음 칸 하나, 행 사이 얇은 선)
- 보조: Finch 목표 편집 시트(위 그림 동그라미, 아래 노랑 저장 버튼 두께) — https://mobbin.com/screens/f6ac5e9b-eecc-47ee-8471-37bf5b393011
- 보조: Finch Plus(가운데 캐릭터 + 빛줄기, 혜택 문장 1~2개, 흰 큰 버튼) — https://mobbin.com/screens/fa147bb8-a2bb-4c99-bf87-00f28bc44e15

## 공통으로 가져올 점
1. **아래 두께 있는 통통한 버튼·칸, 그림자 없음** — 지금 우리 '아래 두께'를 주인공 버튼에서 더 두껍게(4pt), 나머지 칸은 테두리만.
2. **일러스트 탭 아이콘** — Finch 탭바는 작은 색 그림 아이콘. 우리는 마당 소품(당근·자물쇠·수첩·토끼 발자국)을 같은 선 굵기 SVG로.
3. **소품으로 맥락 만들기** — Finch 프로필의 바인더 고리·우표. 우리는 빨랫줄 집게·종이 테이프·나무 팻말.
4. 섹션 제목은 칸 밖 굵은 글씨, 칸은 한 화면에 2~3개만.
