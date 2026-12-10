# 공부 앱 고르기 레퍼런스 — 검색 2회 + 관련

검색: "select apps to block list with checkboxes" / "choose app categories to allow, grouped list with icons"

| 역할 | 화면 | 가져올 점 |
|---|---|---|
| **주** | Headway 앱 고르기 [1b53a7dd](https://mobbin.com/screens/1b53a7dd-19ca-4d0e-91ef-41a7b377c7e8) | 위 진행 막대, 제목, **카테고리 묶음 + 앱 아이콘 + 원형 체크**, 아래 떠 있는 검색 + 고정 Continue (iOS FamilyActivityPicker와 모양이 비슷해 실제 구현과 이어짐) |
| 보조 | Imprint [c2fe484b](https://mobbin.com/screens/c2fe484b-ce24-4b67-ad60-6d3ab5871274) | 섹션 머리(사전·인강·필기) + 아이콘 + 오른쪽 체크, 하단 Save 알약 |
| 보조 | Turo [eded250f](https://mobbin.com/screens/eded250f-1fb1-44d9-bfdb-712115437656) · Yami [9e389ef8](https://mobbin.com/screens/9e389ef8-7d1a-48dc-823a-b319389a8cbc) | 검색창 + "고른 것만 보기" 토글, 하단 '모두 지우기 / N개 고름' 두 버튼 |
| 참고 | Rover [8705d03b](https://mobbin.com/screens/8705d03b-5b9e-4893-abf9-b962ebd9e641), Lloyds [67b19bdf](https://mobbin.com/screens/67b19bdf-6cde-4148-b1cf-7556560fe6a8) | 아이콘 + 제목 + 설명 + 체크 카드 줄 |

iOS 실제 구현은 시스템 피커(앱 이름·아이콘을 시스템이 그림) → 우리 화면은 "설명 + 고른 앱 미리보기 + [앱 고르기] 버튼"이고, 목록 디자인은 Android용.
