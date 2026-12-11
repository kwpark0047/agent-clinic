# Phase 6 구현 계획 — 환자 목록

## Step 1. 홈 뷰에 환자 목록 표시

- [ ] `src/views/home.ts`의 `homePage(patients)`가 빈 상태 또는 표를 렌더링한다.
      증상 표시 이름은 `getSymptom(patient.symptom)`, 심각도는 `SEVERITY_LABELS`,
      사용자 입력은 `escapeHtml` 헬퍼를 사용한다.

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 없이 `homePage` 시그니처 변경이 통과한다. (호출부는 다음 Step)

## Step 2. `GET /`를 DB 목록에 연결하고 레이아웃 네비게이션 추가

- [ ] `src/app.ts`의 `GET /`가 `homePage(listPatients(db))`를 반환한다.
- [ ] `src/views/layout.ts` 본문 상단에 홈·환자 접수 네비게이션 링크를 추가한다.

**검증**

```sh
npm run typecheck
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
```

**완료 조건:** `200`이 반환되고 홈에 빈 상태 문구와 네비게이션 링크가 보인다.

## Step 3. 목록 통합 테스트 추가

- [ ] `src/patients-pages.test.ts`에 목록 표시·링크·이스케이프 테스트를 추가한다.

**검증**

```sh
npm test
```

**완료 조건:** 신규 테스트 포함 전체 테스트가 통과한다.

## 작업 순서 요약

Step 1 → Step 2 → Step 3. 모두 순차 (같은 파일·라우트를 만지므로 병렬 불가).

## 진행 상태

- [ ] Step 1. 홈 뷰 목록 렌더링
- [ ] Step 2. `GET /` 연결과 네비게이션
- [ ] Step 3. 목록 테스트
