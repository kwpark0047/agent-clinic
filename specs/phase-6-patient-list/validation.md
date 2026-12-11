# Phase 6 검증 — 환자 목록

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

화면 확인은 브라우저 대신 curl로 HTML 패턴을 기계적으로 대조한다.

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
  기대: 오류 없이 기동, 접속 URL 로그 출력.

## C. 화면 계약

- [x] **C1. 홈 빈 상태**
  ```sh
  curl -s http://localhost:3000/ | grep -E "아직 등록된 환자가 없습니다|환자 접수"
  ```
  기대: 실DB에 환자가 없을 때 두 패턴이 출력된다.

- [x] **C2. 네비게이션 링크**
  ```sh
  curl -s http://localhost:3000/ | grep -E 'href="/patients/new"|href="/"'
  ```
  기대: 홈과 환자 접수 링크가 출력된다.

- [x] **C3. 목록·상세 링크 (테스트로 검증)**
  `src/patients-pages.test.ts`가 접수한 환자의 이름·증상 표시 이름·심각도·접수일과
  `/patients/<id>` 링크를 검증한다. 실DB를 오염시키지 않기 위해 curl로는 접수하지 않는다.

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 6 항목과 Phase 2 네비게이션 항목이 실제 구현과 일치한다.
- [x] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E3.** 변경 파일이 `specs/phase-6-patient-list/`, `src/views/home.ts`,
  `src/views/layout.ts`, `src/app.ts`, `src/patients-pages.test.ts`, `specs/roadmap.md`
  범위를 벗어나지 않는다.

## F. Vitest 통합 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. 목록 테스트**
  접수 후 홈에 환자가 표시되고, 이름이 상세 경로로 링크되며, 사용자 입력이
  이스케이프되는지 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 홈이 계속 빈 상태 | `GET /`가 `listPatients(db)`를 넘기는지 |
| 증상 표시 이름이 비어 있음 | `getSymptom`이 Phase 4 상수와 같은 id를 보는지 |
| 네비게이션이 없음 | 레이아웃 본문 상단 링크를 넣었는지 |
| XSS 패턴이 그대로 출력됨 | 이름·모델 이스케이프 누락 여부 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되고, `typecheck` 에러 0건이어야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0, Linux. 포트 3000은 다른 프로젝트의 개발 서버가
사용 중이어서 `PORT=3100` 개발 서버에서 curl로 검증했다. 목록의 실제 행 표시는
실DB를 오염시키지 않기 위해 Vitest(`:memory:`)로 검증했다(C3).

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| B1 | 통과 | `PORT=3100 npm run dev` 기동 유지 (watch 자동 재시작) |
| C1 | 통과 | `HOME 200`, 빈 상태 문구·환자 접수 패턴 출력 |
| C2 | 통과 | 홈(`/`)·환자 접수(`/patients/new`) 링크 출력 |
| C3 | 통과 | Vitest 목록 테스트 (이름·증상·심각도·접수일·상세 링크) |
| E1 | 통과 | roadmap Phase 6 체크 및 완료 상태, Phase 2 네비게이션 항목 체크 (본 커밋) |
| E2 | 통과 | `feat:`, `docs:` Conventional Commits |
| E3 | 통과 | 변경 파일은 Phase 6 스펙·구현 범위에 한정 |
| F1 | 통과 | `npm test` → 4 files, 33 tests passed, exit 0 |
| F2 | 통과 | 빈 상태·목록 표시·상세 링크·이스케이프 테스트 |
