# Phase 5 검증 — 환자 접수

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

화면 확인은 curl의 HTML 응답으로 기계적으로 대조한다.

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
  기대: 오류 없이 기동. (포트 3000 점유 시 `PORT=3100` 사용)

## C. 화면·API 계약

- [ ] **C1. 접수 폼 열림**
  ```sh
  curl -s http://localhost:3100/patients/new | grep -E "환자 접수|name=\"name\"|name=\"model\"|name=\"symptom\"|name=\"severity\""
  ```
  기대: 폼 제목과 4개 필드 패턴이 출력된다.

- [ ] **C2. 빈 이름은 400**
  ```sh
  curl -s -w "\n%{http_code}\n" -d "name=&model=model-a&symptom=hallucination&severity=high" http://localhost:3100/patients | grep -E "이름을 입력|400"
  ```
  기대: 오류 문구와 `400`이 출력되고 DB에는 저장되지 않는다.

- [ ] **C3. 잘못된 증상은 400**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -d "name=a&model=b&symptom=nope&severity=high" http://localhost:3100/patients
  ```
  기대: `400`.

- [ ] **C4. 잘못된 심각도는 400**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -d "name=a&model=b&symptom=hallucination&severity=nope" http://localhost:3100/patients
  ```
  기대: `400`.

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 5 항목이 실제 구현과 일치한다.
- [ ] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [ ] **E3.** 변경 파일이 `specs/phase-5-patient-intake/`, `src/views/escape.ts`,
  `src/views/patient-form.ts`, `src/routes/pages.ts`, `src/routes/patients.ts`,
  `src/app.ts`, `src/patients-pages.test.ts` 범위를 벗어나지 않는다.

## F. 자동 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. 접수 통합 테스트**
  유효한 접수 → 302 리다이렉트 + DB 저장, 검증 실패 3종을 `src/patients-pages.test.ts`가 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 폼이 404 | 페이지 라우트 마운트 순서와 정적 파일 미들웨어 우선 여부 |
| 400이 아니라 302 | 검증 순서(trim → 빈 값 → 허용값) 확인 |
| 입력값이 비어 렌더링됨 | `value`에 `escapeHtml` 적용 여부와 `selected` 처리 |
| 테스트가 실DB를 건드림 | 앱 팩토리에 `:memory:` DB를 주입하는지 |

## 완료 선언 조건

requirements의 수용 기준 1~6이 모두 확인되고 A~C, E, F가 통과해야 완료다.
정상 접수의 상세 페이지 연결은 Phase 7 완료 시점에 확인되며, 이번 Phase에서는
리다이렉트 경로와 DB 저장으로 검증한다.

## 실행 결과

(작성 시점: 미실행)
