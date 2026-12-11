# Phase 6 검증 — 환자 목록

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

화면 확인은 브라우저 대신 curl로 HTML 패턴을 기계적으로 대조한다.

## A. 환경·정적 검사

- [ ] **A1. Node 버전**
  ```sh
  node -v
  ```
  기대: `v24` 이상.

- [ ] **A2. 타입 검사**
  ```sh
  npm run typecheck
  ```
  기대: exit code 0, 에러 0건.

## B. 서버 기동

- [ ] **B1. 개발 서버 실행**
  ```sh
  npm run dev
  ```
  기대: 오류 없이 기동, 접속 URL 로그 출력.

## C. 화면 계약

- [ ] **C1. 홈 빈 상태**
  ```sh
  curl -s http://localhost:3000/ | grep -E "아직 등록된 환자가 없습니다|환자 접수"
  ```
  기대: 실DB에 환자가 없을 때 두 패턴이 출력된다.

- [ ] **C2. 네비게이션 링크**
  ```sh
  curl -s http://localhost:3000/ | grep -E 'href="/patients/new"|href="/"'
  ```
  기대: 홈과 환자 접수 링크가 출력된다.

- [ ] **C3. 목록·상세 링크 (테스트로 검증)**
  `src/patients-pages.test.ts`가 접수한 환자의 이름·증상 표시 이름·심각도·접수일과
  `/patients/<id>` 링크를 검증한다. 실DB를 오염시키지 않기 위해 curl로는 접수하지 않는다.

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 6 항목과 Phase 2 네비게이션 항목이 실제 구현과 일치한다.
- [ ] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [ ] **E3.** 변경 파일이 `specs/phase-6-patient-list/`, `src/views/home.ts`,
  `src/views/layout.ts`, `src/app.ts`, `src/patients-pages.test.ts`, `specs/roadmap.md`
  범위를 벗어나지 않는다.

## F. Vitest 통합 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. 목록 테스트**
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

## 실행 결과

(작성 시점: 미실행)
