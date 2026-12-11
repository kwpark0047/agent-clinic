# Phase 7 검증 — 환자 상세와 404

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

화면 확인은 브라우저 대신 curl HTML 패턴 대조로 검증한다.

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

## B. 서버 기동

- [x] **B1. 개발 서버 실행**
  ```sh
  npm run dev
  ```
  기대: `http://localhost:3000` 접속 가능 (포트 점유 시 `PORT` 지정).

## C. 상세·404 계약

- [x] **C1. 없는 ID 상세**
  ```sh
  curl -s http://localhost:3000/patients/999999 | grep "페이지를 찾을 수 없습니다"
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/patients/999999
  ```
  기대: 패턴 출력 + `404`.

- [x] **C2. 잘못된 형식 ID**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/patients/abc
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/patients/0
  ```
  기대: 모두 `404` (500 아님).

- [x] **C3. 정상 상세 (Vitest로 검증)**
  실제 DB를 오염시키지 않기 위해 `:memory:` DB의 Vitest 통합 테스트로 확인한다
  (`src/patients-pages.test.ts` 상세 describe).
  기대: 없는 ID는 404, 있는 ID는 200 상세.

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md` Phase 7 항목과 Phase 4 두 번째 체크박스가
  실제 구현과 일치한다 (폼 Phase 5 + 상세 Phase 7 모두 `SYMPTOMS` 사용).
- [x] **E2.** 변경 파일이 `src/db.ts`, `src/views/patient-detail.ts`,
  `src/routes/pages.ts`, `src/patients-pages.test.ts`와 본 스펙·roadmap 범위를
  벗어나지 않는다.

## F. 자동 테스트

- [x] **F1.** `npm test` 전체 통과.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 상세 경로가 404만 반환 | `getPatientById`가 실제로 DB를 조회하는지, 행 매핑 확인 |
| `abc` ID에서 500 | ID 형식 검증(양의 정수) 위치, 예외가 전파되는지 |
| 타이틀에 원본 태그 노출 | 타이틀 합성 시 이름에 `escapeHtml`을 적용했는지 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 통과하고, 정상 ID는 상세 200, 없는 ID와
잘못된 ID는 404 HTML이어야 한다.

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0, 개발 서버 `PORT=3100`(`node --watch` 자동 재시작).

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| B1 | 통과 | `PORT=3100` 개발 서버 응답 확인 (watch 재시작) |
| C1 | 통과 | 없는 ID → 본문 "페이지를 찾을 수 없습니다." + `404` |
| C2 | 통과 | `abc` → 404, `0` → 404 (500 아님) |
| C3 | 통과 | Vitest 상세 200 테스트 (이름·모델·증상·심각도·접수일·링크) |
| E1 | 통과 | roadmap Phase 7 체크 + Phase 4 두 번째 체크박스 체크 (본 커밋) |
| E2 | 통과 | 변경 파일은 Phase 7 범위(스펙·roadmap·`src/db.ts`·`patient-detail.ts`·`pages.ts`·테스트)에 한정 |
| F1 | 통과 | `npm test` → 4 files, 40 tests passed |

회귀 확인: `GET /patients/new` 200, `GET /api/patients` 빈 목록 유지(실DB 미오염).
Phase 5 접수 → 리다이렉트 상세 연결은 Vitest에서 Location 경로를 그대로 요청해
200 상세가 열리는 것으로 확인했다.
