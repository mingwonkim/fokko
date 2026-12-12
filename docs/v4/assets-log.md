# 이미지 생성 기록 (v4)

## 2026-12-10 · 마스코트 5단계 (1장 생성, 5장으로 자름)
- 도구: Dreamina (웹), 모델 GPT Image 2.5, 2:1 · 2K · High, 1장, 30 크레딧 (잔액 1226 → 1196)
- 프롬프트:
  > Original mascot character sheet, flat 2D vector illustration, one soft jelly blob creature shown in 5 states left to right on a plain off-white background, evenly spaced, same character in every pose: 1 firm and bouncy round jelly with a tiny curled sprout on top, bright happy eyes; 2 slightly soft, calm smile; 3 wrinkled and saggy, sleepy half-closed eyes; 4 drooping and melting downward, tired face; 5 fully melted into a flat puddle with closed eyes. Coral peach body color, small pink cheeks, thin dark outline, simple dot eyes, hand-drawn sticker style with subtle paper grain, minimal shading, no text, no logos, not resembling any existing character
- 후처리: 같은 배율(400px 칸)로 5칸 자름 → 가장자리부터 종이색만 지워 투명 배경 → 작은 조각 제거
- 결과: `phone/assets/mascot/mascot-{clear,calm,sleepy,tired,asleep}.png` (탱탱·말랑·쭈글·흐물·녹음)
- 앱에서는 녹은 정도(0~4)에 따라 이웃한 두 장을 겹쳐 바꾸고, 숨쉬듯 살짝 늘었다 줄어든다.

## 아직 없는 그림
- 집중(책 든 모습)·묻기·칭찬·걱정 표정은 지금 5단계 그림으로 대신함 → 같은 캐릭터로 추가 생성 필요

## 2026-12-11 · 지친 토끼 시안 (코랄 젤리 폐기 후)
- Dreamina GPT Image 2.5, 16:9 2K High, 2장 60크레딧 (잔액 1226 → 1166). 결과 `docs/v4/rabbit/`, 프롬프트 요지·Fable 의견은 `docs/v4/rabbit/README.md`.
- 2차(12/11): 미루 참고 이미지 + Fable 프롬프트, 1K·Low 8장 48크레딧(1166 → 1118). 1차 3안은 폐기·삭제. 상세 `docs/v4/rabbit/README.md`.
- 3차(12/11): 얼굴 차별화·거의 흰 털 9장 + 토끼 디테일 강화 9장, 1K·Low 108크레딧(1118 → 1010). 1·2차 파일 삭제. 누적 216.
- 4차(12/11): 레퍼런스 캐릭터별 1장씩 9장, 1K·Low 54크레딧(1010 → 956). 누적 270. 상세 `docs/v4/rabbit/README.md`.
- 5차(12/11): 레퍼런스별 1장씩 더(다른 변주) 9장, 1K·Low 54크레딧(956 → 902). 누적 324(300 상한 이번만 해제). 상세 `docs/v4/rabbit/README.md`.
- 확정 1단계(12/11): 5차 5번 분홍 포인트 편집 후보 3장, 1K·Low 18크레딧(902 → 884). 누적 342.
- 확정 보완(12/11): 원본+은은한 분홍+눈 뜬 버전 2장, 1K·Low 12크레딧(884 → 872). 누적 354.
- 확정 보완 2(12/11): 원본+C안 눈 2장, 1K·Low 12크레딧(872 → 860). 누적 366.
- 두 방향(12/11): (가) C 색만·(나) A 표정만 2장, 1K·Low 12크레딧(860 → 848). 누적 378.
- 6차(12/12): v5-5 얼굴 + 미루 그림체 3방향, 1차 3장 + 2차 3장, 1K·Low 36크레딧(Dreamina 잔액 568에서 시작, 다른 세션 사용과 겹쳐 끝 잔액은 512). 누적 414. 상세 `docs/v4/rabbit/README.md`.
- 확정 벡터(12/12): 6차 1번을 미루 규칙으로 코드로 다시 그림(`docs/v4/rabbit/vector/rabbit.mjs`), 상태 9개 + 아이콘 후보. 크레딧 0. 앱 그림 `phone/assets/mascot/rabbit-*.png`(옛 젤리 5장 삭제).
- 다시 그림(12/12): 주인님 퇴짜(고른 것과 다르게 생김) → 원화 v6-1을 그대로 따라 그린 벡터(`docs/v4/rabbit/vector/trace.py`·`states.py`)로 상태 9개·아이콘 후보 교체. 크레딧 0. 누적 414.
- 원본 메인 + 상태(12/12): 원본 v6-1을 메인으로(투명 PNG), 드리미나 GPT Image 2.5 Sunburst 1:1·1K·Medium로 상태 12장(1차 9 + 재작업 3) × 4 = 48크레딧. 잔액 183 → 69(다른 세션 동시 사용 포함). 누적 462. 상세 `docs/v4/rabbit/README.md`.
- 큰 눈·어지러운 단계(12/12): 드리미나 6장(탱탱 큰 눈, 살짝 어질, 뱅글, 휘청, 집중 달리기, 당당) × 4 = 24크레딧. 잔액 39 → 3(다른 세션 동시 사용 포함). 누적 486. 묻기·걱정·집중 눈썹·어질 눈은 크레딧 부족으로 다음에.
