# Phase 8 검증 — 처방전 기록

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

브라우저 GUI 확인 대신 curl로 상태 코드와 본문 패턴을 대조한다.
유효한 처방 저장은 실제 `data/clinic.db`를 오염시키지 않기 위해
Vitest(`:memory:` / 임시 파일)에서 검증하고, curl은 오류 경로 위주로 확인한다.
포트 3000이 다른 앱에 점유돼 있으면 개발 서버 포트(`PORT=3100`)로 대체한다.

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
  기대: experimental 경고 외에 오류 없이 기동, 접속 URL 로그 출력.

## C. 화면·API 계약 (curl)

- [ ] **C1. 없는 환자 처방 거부**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -X POST -d "content=메모" http://localhost:3100/patients/999999/prescriptions
  ```
  기대: `404`.

- [ ] **C2. 잘못된 ID 처방 거부**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -X POST -d "content=메모" http://localhost:3100/patients/abc/prescriptions
  ```
  기대: `404`.

- [ ] **C3. 회귀 확인**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  curl -s http://localhost:3100/api/patients
  ```
  기대: 홈 `200`, API 응답 유지 (curl로 실DB에 행을 만들지 않았으므로 내용이 같음).

## E. 문서·이력

- [ ] **E1.** `validation.md`의 실행 결과 표가 채워져 있고, 확인하지 못한 항목은
      미해결로 남는다.
- [ ] **E2.** `specs/roadmap.md`의 Phase 8 항목이 실제 구현과 일치한다.
- [ ] **E3.** 변경 파일이 `specs/phase-8-prescriptions/`, `specs/roadmap.md`,
      `src/db.ts`, `src/db.test.ts`, `src/routes/pages.ts`,
      `src/views/patient-detail.ts`, `src/patients-pages.test.ts` 범위를
      벗어나지 않는다.

## F. Vitest 통합 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. 처방 저장·표시**
  접수 → 처방 POST 302 → 상세 조회 시 내용이 표시되고, 두 건이면 최신순인지 검증한다.

- [ ] **F3. 오류 경로**
  빈 내용 400(행 없음)과 없는 환자 404(행 없음), XSS 이스케이프를 검증한다.

- [ ] **F4. 영속성**
  임시 파일 DB에서 처방 행이 닫고 다시 열어도 유지되는지 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 처방이 상세에 안 보임 | `GET` 핸들러가 `listPrescriptions`를 전달하는지, 순서가 `id DESC`인지 |
| 빈 내용인데 저장됨 | trim 후 빈 문자열 검증이 POST 핸들러에 있는지 |
| 없는 환자에도 저장됨 | 저장 전 `getPatientById` 존재 확인이 있는지 (FK만으로 막지 않음) |
| 태그가 그대로 출력됨 | 상세 뷰가 `escapeHtml(content)`를 거치는지 |
| 테스트가 실DB를 건드림 | 테스트 앱이 `:memory:`를 주입하는지 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되고, `typecheck` 에러 0건이어야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과

| 항목 | 결과 | 근거 |
| --- | --- | --- |

(작성 시점: 미실행)
