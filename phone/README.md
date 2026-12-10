# Fokko 폰 앱 (Expo) — 리뉴얼 1차안

기획: `../docs/v4/PRD.md` · 설계서: `../docs/v4/app-design-spec.md`

- 지금은 **가짜 데이터**(`src/data/fake.ts`)로 화면만 있다. 화면 시간 측정·잠금(네이티브)은 다음 단계.
- 규칙: `src/domain/rules.ts` (PRD 5장) — `npm test`
- 화면 목록: `/gallery`

```
npm install
npm test
npm run typecheck
npx expo start        # 개발 서버
npx expo export -p web  # 미리보기 PNG용 웹 빌드
```
