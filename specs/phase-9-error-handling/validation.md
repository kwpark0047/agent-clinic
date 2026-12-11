# Phase 9 검증 — 오류 처리 정리

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

포트 3000은 다른 프로젝트가 사용 중이므로 개발 서버 검증은
`PORT=3100` 서버(`http://localhost:3100`)에서 수행한다.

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
  PORT=3100 npm run dev
  ```
  기대: 오류 없이 기동하고 접속 URL 로그가 출력된다.

## C. 오류 응답 계약

- [x] **C1. 없는 경로 404 템플릿**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3100/no-such-page
  curl -s http://localhost:3100/no-such-page | grep "페이지를 찾을 수 없습니다."
  ```
  기대: `404 text/html`와 안내 문구 출력.

- [x] **C2. 잘못된 ID 404**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/patients/999999
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/patients/abc
  ```
  기대: 모두 `404`.

- [x] **C3. 비정상 POST 후에도 서버 생존**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3100/patients
  curl -s -o /dev/null -w "%{http_code}\n" -H "Content-Type: text/plain" -d "x" http://localhost:3100/patients
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3100/patients/999999/prescriptions
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  curl -s http://localhost:3100/api/patients
  ```
  기대: `400`, `400`, `404`, `200` 순서이며 마지막 API는 정상 JSON을 반환한다.

- [x] **C4. 잘못된 PORT 환경변수 방어**
  ```sh
  PORT=abc node src/server.ts
  ```
  기대: NaN 포트 오류로 죽지 않고 기본 포트 3000으로 기동을 시도한다.
  (3000 사용 중이면 그 사유로 종료되며, 포트 파싱 실패가 아님을 로그로 확인)

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 9 항목이 실제 구현과 일치한다.
- [x] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E3.** 변경 파일이 `specs/phase-9-error-handling/`, `src/views/server-error.ts`,
  `src/app.ts`, `src/server.ts`, `src/error-handling.test.ts` 범위를 벗어나지 않는다.

## F. Vitest 단위·통합 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. 500 템플릿 테스트**
  닫힌 DB로 예외를 발생시켜 500 HTML(제목·안내·레이아웃 푸터)을 검증한다.
  응답에 예외 메시지가 포함되지 않아야 한다.

- [x] **F3. 서버 생존·입력 유지 테스트**
  잘못된 요청 연속 전송 후 정상 요청 200, 접수 폼 400에서 입력값 유지를 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 500 대신 Hono 기본 오류 응답 | `app.onError`가 모든 라우트 등록 뒤에 있는지 |
| 500 응답에 예외 상세 노출 | 템플릿에 `err` 객체를 넣지 않았는지 |
| 빈 본문 POST가 예외로 번짐 | `parseBody` 결과가 `{}`인지, 검증이 400으로 수렴하는지 |
| `PORT=abc` 기동 실패 | `Number.isInteger` 범위 검사가 3000으로 대체하는지 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되고, 비정상 입력 후에도 서버가
정상 응답을 반환하는 것이 확인되어야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0, Linux. 개발 서버는 `PORT=3100`에서 검증했다
(3000은 다른 프로젝트가 사용 중).

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| B1 | 통과 | `PORT=3100 npm run dev` watch 서버 응답 유지 |
| C1 | 통과 | `404 text/html`, "페이지를 찾을 수 없습니다." 출력 |
| C2 | 통과 | `/patients/999999`, `/patients/abc` 모두 404 |
| C3 | 통과 | `400`, `400`, `404`, `200` 순서, API 정상 JSON 반환 (서버 생존) |
| C4 | 통과 | `PORT=abc` 기동 시 NaN이 아닌 `EADDRINUSE :::3000` — 기본 포트 3000으로 대체됨 확인 |
| E1 | 통과 | roadmap Phase 9 체크 및 완료 상태 반영 (본 커밋) |
| E2 | 통과 | `feat:`, `docs:` Conventional Commits |
| E3 | 통과 | 변경 파일은 Phase 9 스펙·구현 범위에 한정 |
| F1 | 통과 | `npm test` → 5 files, 48 tests passed, exit 0 |
| F2 | 통과 | 닫힌 DB 예외 → 500 HTML 템플릿·푸터 확인, 예외 상세 미노출 |
| F3 | 통과 | 잘못된 요청 연속 전송 후 200, 접수 폼 400에서 `value="kept-model"` 유지 확인 |

500 경로는 실제 운영 서버에서는 의도적으로 발생시킬 수 없어 Vitest에서
닫힌 DB로 검증했다(F2).
