# Phase 5 검증 — 환자 접수

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

화면 확인은 curl의 HTML 응답으로 기계적으로 대조한다.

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
  기대: 오류 없이 기동. (포트 3000 점유 시 `PORT=3100` 사용)

## C. 화면·API 계약

- [x] **C1. 접수 폼 열림**
  ```sh
  curl -s http://localhost:3100/patients/new | grep -E "환자 접수|name=\"name\"|name=\"model\"|name=\"symptom\"|name=\"severity\""
  ```
  기대: 폼 제목과 4개 필드 패턴이 출력된다.

- [x] **C2. 빈 이름은 400**
  ```sh
  curl -s -w "\n%{http_code}\n" -d "name=&model=model-a&symptom=hallucination&severity=high" http://localhost:3100/patients | grep -E "이름을 입력|400"
  ```
  기대: 오류 문구와 `400`이 출력되고 DB에는 저장되지 않는다.

- [x] **C3. 잘못된 증상은 400**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -d "name=a&model=b&symptom=nope&severity=high" http://localhost:3100/patients
  ```
  기대: `400`.

- [x] **C4. 잘못된 심각도는 400**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -d "name=a&model=b&symptom=hallucination&severity=nope" http://localhost:3100/patients
  ```
  기대: `400`.

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 5 항목이 실제 구현과 일치한다.
- [x] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E3.** 변경 파일이 `specs/phase-5-patient-intake/`, `src/views/escape.ts`,
  `src/views/patient-form.ts`, `src/routes/pages.ts`, `src/routes/patients.ts`,
  `src/app.ts`, `src/patients-pages.test.ts` 범위를 벗어나지 않는다.

## F. 자동 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. 접수 통합 테스트**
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

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0. 포트 3000 점유로 검증은 `PORT=3100` 개발 서버에서 수행했다.

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0 |
| B1 | 통과 | `PORT=3100` 개발 서버 기동 유지 (watch 재시작) |
| C1 | 통과 | 폼 제목·4개 필드·증상/심각도 선택지 패턴 출력 |
| C2 | 통과 | 빈 이름 → `400`, "이름을 입력해 주세요.", 모델 입력값 유지 출력, 목록 API 빈 배열 유지 |
| C3 | 통과 | 잘못된 증상 → `400` |
| C4 | 통과 | 잘못된 심각도 → `400` |
| E1 | 통과 | roadmap Phase 5 체크 및 상태 반영 (본 커밋) |
| E2 | 통과 | `docs:`/`feat:` Conventional Commits |
| E3 | 통과 | 변경 파일은 스펙·구현 범위에 한정 |
| F1 | 통과 | `npm test` → 4 files, 30 tests passed |
| F2 | 통과 | 유효한 접수 302 + DB 저장, 검증 실패 3종, XSS 이스케이프 테스트 통과 |

정상 접수의 상세 페이지 본문 연결은 Phase 7에서 확인한다 (이번 Phase는 `Location: /patients/<id>` 경로와 DB 저장까지 검증).
