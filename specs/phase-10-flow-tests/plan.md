# Phase 10 구현 계획 — 핵심 경로 테스트

## Step 1. `src/app.test.ts` 테스트 격리

- [x] 파일 상단의 공유 `db`/`app` 상수를 `beforeEach` 초기화로 교체한다.
  테스트 본문과 단언은 변경하지 않는다.

**검증**

```sh
npm test src/app.test.ts
```

**완료 조건:** 기존 테스트 수가 그대로 통과한다.

## Step 2. 전체 흐름 시나리오 테스트 추가

- [x] `src/flow.test.ts`에 접수 → 목록 → 상세 → 처방(최신순) → 404 흐름을
  하나의 시나리오로 작성한다 (`:memory:` DB, 실제 폼 전송).

**검증**

```sh
npm test src/flow.test.ts
npm test
npm run typecheck
```

**완료 조건:** 시나리오 통과, 전체 테스트 통과, 타입 에러 0건.

## 작업 순서 요약

Step 1 → Step 2 (순서 의존: 격리 수정 후 시나리오 추가)

## 진행 상태

- [x] Step 1. `src/app.test.ts` 테스트 격리
- [x] Step 2. 전체 흐름 시나리오 테스트 추가
