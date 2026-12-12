너는 시니어 프로덕트 디자이너 겸 React Native 프론트엔드 아키텍트다. 한국어로 답한다. 코드는 수정하지 말고 읽기만 해라.

대상: "Fokko" 폰 앱(iOS·Android, Expo/React Native, `phone/`) 전면 UI/UX 리디자인. 웹 앱은 없다(Safari 확장 카드만 같은 브랜드).
먼저 읽을 것: docs/v4/PRD.md, docs/v4/app-design-spec.md(이전 설계서 — 민트 톤, 이번에 버린다), docs/v4/app-deviations.md, phone/src/ui/tokens.ts, phone/src/ui/kit.tsx, phone/src/app/(tabs)/*.tsx, phone/src/app/focus.tsx, focus-start.tsx, onboarding.tsx, intervene.tsx, nudge.tsx, limit-reached.tsx, nudge-settings.tsx, phone/src/mascot/Mascot.tsx, docs/v4/icon/ (확정 앱 아이콘), docs/v4/design/refs/*.md(있으면 Mobbin 레퍼런스).

앱 한 줄: ADHD 성향 학생·직장인이 혼자 폰 사용을 줄이고 한 가지 일에 집중하게 돕는 앱. 4탭(오늘·잠금·기록·친구 탭 자리 — 지금 '친구' 탭은 공유·순위 없이 혼자 보는 탭이어야 함), 온보딩, 개입 카드 5종(숨쉬기·묻기·쇼츠·웹툰·앱 넘나들기), 오늘의 미션(집중 ≥ 사용), 집중 돕기 5개, 집중 소리 16개, 하루 한마디 84개, Safari 확장.

사용자(주인님) 확정 사항 — 반드시 지킨다:
- 캐릭터: 확정된 토끼 그림 9장(phone/assets/mascot: focus·clear(탱탱)·wobbly(살짝 어질)·dizzy(뱅글)·reeling(휘청)·praise·ask·worry·yawn=원본 메인)을 그대로 쓴다. 새 캐릭터를 그리지 않는다. 폰 사용 단계는 녹지 않고 눈 뱅글뱅글·비틀.
- 브랜드: 앱 아이콘 = 남색 #1B2342 + 배경 얕은 심도 블러 + 빨강 오라(#D81E2C 계열) + 초집중 토끼. 앱 화면도 이 아이콘과 같은 서비스로 보여야 한다.
- 톤: '비장·초집중·혼자 고독하게 쌓는 노력' + 토끼의 귀여움. 요즘어디식 트렌디 파스텔을 그대로 가져오지 말 것. 밝은 모드/어두운 모드 중 무엇을 기본으로 할지, 남색·빨강을 어디에 얼마나 쓸지 근거와 함께 정하라(빨강은 경고색과 겹치니 의미 규칙 필요).
- 혼자 쓰는 앱: 공유·친구·순위·리그 없음. '의료기기 아님' 고지 화면 없음. 의료 효과 약속 문구 금지.
- 기능·로직은 그대로. 화면 구조·흐름 개선은 좋지만 기능 추가·삭제 없음. 하루 한마디 문구는 바꾸지 않는다(배치·타이포만).
- AI 티 나지 않게: 과한 그라데이션·광택·이모지·반짝이·모든 카드 동일 반경/그림자 반복 금지. 사람이 다듬은 결정(비대칭 여백, 한 강조색, 큰 숫자 하나)을 명시.
- 업계 표준·검증된 패턴(Mobbin). 정보 과밀 금지. 인터랙티브 모션 + reduced-motion 대응.

이미지 생성: Higgsfield 크레딧이 거의 없다(0.84). 생성 이미지는 최대 0~3장으로 계획하고, 배경 블러·오라는 react-native-svg 그라데이션 등 코드로 그리는 방안을 우선 설계하라. 쓸 수 있는 모델: GPT Image 2.6(auto), Nano Banana 2.1/3, Seedream 5.5, Recraft V4.1(벡터·아이콘). 드리미나도 가능.

산출물(마크다운 설계서 — 이대로 Opus가 구현한다, 3,000~5,000자):
1. 방향 결정: 밝음/어두움 기본, 브랜드 근거(아이콘과의 연결), 버린 대안 1~2개와 이유.
2. 정보 구조·그리드(390×844 기준 여백·열), 탭바.
3. 화면별 레이아웃·컴포넌트 명세(크기·간격·타이포·상태): 오늘(홈), 집중 시작·집중 중·집중 끝, 잠금 탭·한계 시트·잠금 시간 편집, 기록, 넷째 탭(혼자 보는 토끼·칭호/성장), 온보딩 8단계, 개입 카드·전체 화면, 한계 도달, 설정(개입·한마디 알림), iOS 스크린타임 권한·단축어 안내 화면, 하루 한마디 배치.
4. 브랜드 시스템: 색 토큰(hex, 대비 4.5:1 확인 — 표로), 상태별(탱탱~휘청·집중·칭찬) 무대 색, 글꼴(시스템)·크기 스케일, 반경·그림자·아이콘(lucide)·토끼 배치 규칙. 지금 tokens.ts 키(color.bg, surface, surfaceMuted, ink, inkSub, inkFaint, line, accent, accentInk, accentSoft, onAccent, good, goodSoft, warn, warnSoft, dark, onDark, scrim, stateTint)를 유지하거나 매핑표로 바꿔 화면 코드 변경을 최소화하라.
5. 모션 명세: 트리거·속성·지속시간·스프링 값(react-native-reanimated 4).
6. 에셋 목록(코드 그림 우선).
7. 구현 순서와 완료 기준, 접근성 체크리스트.
