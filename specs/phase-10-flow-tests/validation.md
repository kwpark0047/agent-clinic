# Phase 10 검증 — 핵심 경로 테스트

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

이번 Phase는 테스트만 추가하므로 화면·서버 계약은 바꾸지 않는다.
서버 확인은 개발 서버(3100) 회귀(b1)로만 수행한다.

## A. 환경·정적 검사

- [x] **A1. Node 버전**
  ```sh
  node -v
  ```
  기대: `v24` 이상.

- [x] **A2. 타입 검사**
  ```sh
  npm run typecheck
  ```
  기대: exit code 0, 에러 0건.

- [x] **A3. 의존성 무결성 (새 의존성 없음 확인)**
  ```sh
  git diff --stat package.json package-lock.json
  ```
  기대: diff 없음.

## B. 서버 회귀

- [x] **B1. 개발 서버 회귀**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  curl -s http://localhost:3100/api/patients
  ```
  기대: `200`과 기존 환자 목록 JSON (테스트가 실DB를 건드리지 않음).

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 10 항목이 실제 구현과 일치한다.
- [x] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E3.** 변경 파일이 `specs/phase-10-flow-tests/`, `src/app.test.ts`,
  `src/flow.test.ts`, `specs/roadmap.md` 범위를 벗어나지 않는다.

## F. Vitest 시나리오 테스트

- [x] **F1. 격리 수정 후 기존 파일 테스트**
  ```sh
  npm test src/app.test.ts
  ```
  기대: 기존 테스트 전체 통과 (순서 의존 제거 확인).

- [x] **F2. 전체 흐름 시나리오**
  `src/flow.test.ts`가 접수(302) → 목록 표시 → 상세 표시 → 처방 2건 최신순 →
  없는 ID·경로 404를 한 시나리오로 검증한다.

- [x] **F3. 전체 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 인수인계 없는 테스트 실패 | `beforeEach` 초기화 타이밍, 변수 선언 순서 |
| 시나리오 중간 실패 | 앞 단계 응답(Location, 본문)부터 단계별로 확인 |
| 테스트 후 실DB 행 증가 | `:memory:` 주입 여부, 기본 경로 상수 사용 여부 |

## 완료 선언 조건

A·B·E·F의 필수 항목이 모두 체크되고 `npm test`가 통과해야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → v26.15.0 |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| A3 | 통과 | `package.json`/`package-lock.json` diff 없음 |
| B1 | 통과 | 개발 서버(3100) `HOME 200`, API에 기존 환자 1건만 존재 (테스트 실DB 미접촉) |
| E1 | 통과 | roadmap Phase 10 체크 및 완료 상태 반영 (본 커밋) |
| E2 | 통과 | `docs:`/`feat:` Conventional Commits |
| E3 | 통과 | 변경 파일은 Phase 10 스펙·테스트·roadmap 범위에 한정 |
| F1 | 통과 | `npm test src/app.test.ts` → 14 passed (`beforeEach` 격리 후에도 전체 통과) |
| F2 | 통과 | `src/flow.test.ts` 시나리오: 접수 302 → 목록·API 표시 → 상세 → 처방 2건 최신순 → 없는 ID·경로 404 |
| F3 | 통과 | `npm test` → 7 files, 85 tests passed |
