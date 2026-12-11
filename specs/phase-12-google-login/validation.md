# Phase 12 검증 — 구글 로그인

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

실제 구글 계정으로의 로그인(D1)은 실제 `GOOGLE_CLIENT_ID`와 발급받은 ID
토큰이 필요하므로 이 저장소의 자동 검증 범위 밖에 있다. D1은 완료 선언의
조건에서 분리해 미해결 수동 항목으로 보고한다.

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
  기대: 의존성 파일 diff가 없다.

## B. 서버 기동

- [x] **B1. 활성화 서버 기동과 보호 확인** (별도 터미널)
  ```sh
  SESSION_SECRET=test-secret GOOGLE_CLIENT_ID=test-client-id PORT=3108 npm run dev
  curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3108/
  ```
  기대: `302`와 `/login` 리다이렉트.

- [x] **B2. 비활성화 모드 기동** (별도 터미널)
  ```sh
  SESSION_SECRET=test-secret PORT=3109 npm run dev
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3109/
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3109/login
  ```
  기대: 홈 `200`, `/login` `503`.

## C. 화면·API 계약

- [x] **C1. 미인증 API 차단** (활성화 서버, B1 기준)
  ```sh
  curl -s -w "\n%{http_code}\n" http://localhost:3108/api/patients
  ```
  기대: 401과 `UNAUTHORIZED` JSON.

- [x] **C2. 로그인 화면** (활성화 서버)
  ```sh
  curl -s http://localhost:3108/login | grep -E "accounts.google.com/gsi/client|test-client-id"
  ```
  기대: GIS 스크립트 주소와 테스트 Client ID 출력.

- [x] **C3. 잘못된 토큰 거부** (활성화 서버)
  ```sh
  curl -s -w "\n%{http_code}\n" -H "Content-Type: application/json" -d '{"credential":"invalid"}' http://localhost:3108/auth/google
  ```
  기대: 401 `INVALID_GOOGLE_TOKEN` (네트워크 불가 시에도 동일).

- [x] **C4. 비활성 로그인 거부** (비활성화 서버, B2 기준)
  ```sh
  curl -s -w "\n%{http_code}\n" -H "Content-Type: application/json" -d '{"credential":"x"}' http://localhost:3109/auth/google
  ```
  기대: 503 `LOGIN_NOT_CONFIGURED`.

- [x] **C5. SECRET 없는 기동 실패**
  ```sh
  timeout 5 node src/server.ts
  ```
  기대: `SESSION_SECRET` 명시 오류로 exit 1 (포트 점유 오류가 아님).

## D. 브라우저 수동 확인

- [ ] **D1. 실제 구글 로그인 (수동, 보류 가능)**
  실제 `GOOGLE_CLIENT_ID`로 서버를 띄워 `/login`에서 구글 계정으로 로그인하고
  홈에 접근하는 것을 확인한다. Client ID가 없으면 미해결로 보고한다.

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 12 항목이 실제 구현과 일치한다.
- [x] **E2.** SSOT 개정(1f0ebf9)이 구현 커밋보다 먼저 들어갔다.
- [x] **E3.** 변경 파일이 Phase 12 스펙·인증 범위(`src/auth.ts`, `src/views/login.ts`,
      `src/app.ts`, `src/routes/pages.ts`, `src/server.ts`, 레이아웃·화면의
      사용자 전달, `src/auth.test.ts`)를 벗어나지 않는다.

## F. Vitest 단위·통합 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. 세션 토큰 단위 테스트**
  라운드트립, 서명 변조 거부, 만료 거부를 검증한다.

- [x] **F3. ID 토큰 검증 테스트 (mock fetch)**
  성공, aud 불일치, 만료, 발급자 불일치, HTTP 오류를 검증한다.

- [x] **F4. 활성화·비활성 통합 테스트**
  미인증 302/401, 로그인 쿠키 흐름, 로그아웃, 비활성 503과 로컬 모드를 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 서버가 `SESSION_SECRET` 오류로 죽음 | 환경변수 설정 여부 (`.env.example` 참조) |
| 로그인해도 계속 `/login`으로 이동 | 쿠키가 `session=` 이름인지, 만료(24시간)가 아닌지 |
| 401 `INVALID_GOOGLE_TOKEN`만 나옴 | Client ID가 토큰 발급 때와 같은지, GIS가 다른 Client ID로 초기화됐는지 |
| 정적 CSS가 로그인으로 튐 | 보호 미들웨어의 통과 경로(`/pico.min.css`, `/style.css`) 확인 |
| 토큰 검증 중 네트워크 오류 | `fetchFn` 주입 지점과 전역 `fetch` 사용 여부 확인 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되고 `npm test`가 통과하면 완료로 본다.
D1은 실제 Client ID 확보 후 수동 확인 항목으로 분리 보고한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0, Linux. 비활성 모드는 `PORT=3100` 개발 서버
(`SESSION_SECRET`만 설정), 활성화 모드는 `PORT=3108` 일회성 서버
(`GOOGLE_CLIENT_ID=test-client-id`)로 검증했다. 실제 구글 토큰 검증(D1)은
실제 Client ID가 필요해 미해결로 분리한다.

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → v26.15.0 |
| A2 | 통과 | `npm run typecheck` → exit 0 |
| A3 | 통과 | `package.json`/`package-lock.json` diff 없음 (의존성 추가 없음) |
| B1 | 통과 | 3108: 미인증 `GET /` → 302 `/login` |
| B2 | 통과 | 3100(비활성): 홈 200, `/login` 503 |
| C1 | 통과 | 3108: `GET /api/patients` → 401 `UNAUTHORIZED` |
| C2 | 통과 | 3108 `/login`에 GIS 스크립트와 `test-client-id` 출력 |
| C3 | 통과 | 잘못된 credential POST → 401 `INVALID_GOOGLE_TOKEN` (실 tokeninfo 조회) |
| C4 | 통과 | 비활성 POST `/auth/google` → 503 `LOGIN_NOT_CONFIGURED` (Vitest), curl 503 확인 |
| C5 | 통과 | `SESSION_SECRET` 없는 기동 → `server.ts:12` 명시 오류로 실패 (watch 서버 로그로 확인) |
| D1 | 미해결 | 실제 `GOOGLE_CLIENT_ID`와 실제 구글 계정 로그인 확인 필요. 보류 항목으로 분리 보고 |
| E1 | 통과 | roadmap Phase 12 체크 및 완료 상태 반영 (본 커밋) |
| E2 | 통과 | SSOT 개정 커밋(1f0ebf9)이 구현 커밋보다 먼저 |
| E3 | 통과 | 변경 파일은 Phase 12 스펙·인증 구현·테스트 범위에 한정 |
| F1 | 통과 | `npm test` → 6 files, 84 tests passed |
| F2 | 통과 | `src/auth.test.ts` 세션 라운드트립·변조·만료 테스트 통과 |
| F3 | 통과 | mock fetch로 aud/만료/iss/HTTP 오류 거부 테스트 통과 |
| F4 | 통과 | 활성화 302/401·쿠키 흐름·로그아웃, 비활성 503 통합 테스트 통과 |
