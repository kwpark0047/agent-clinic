# Phase 12 검증 — 구글 로그인

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

실제 구글 계정으로의 로그인(D1)은 실제 `GOOGLE_CLIENT_ID`와 발급받은 ID
토큰이 필요하므로 이 저장소의 자동 검증 범위 밖에 있다. D1은 완료 선언의
조건에서 분리해 미해결 수동 항목으로 보고한다.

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

- [ ] **A3. 의존성 무결성 (새 의존성 없음 확인)**
  ```sh
  git diff --stat package.json package-lock.json
  ```
  기대: 의존성 파일 diff가 없다.

## B. 서버 기동

- [ ] **B1. 활성화 서버 기동과 보호 확인** (별도 터미널)
  ```sh
  SESSION_SECRET=test-secret GOOGLE_CLIENT_ID=test-client-id PORT=3108 npm run dev
  curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3108/
  ```
  기대: `302`와 `/login` 리다이렉트.

- [ ] **B2. 비활성화 모드 기동** (별도 터미널)
  ```sh
  SESSION_SECRET=test-secret PORT=3109 npm run dev
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3109/
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3109/login
  ```
  기대: 홈 `200`, `/login` `503`.

## C. 화면·API 계약

- [ ] **C1. 미인증 API 차단** (활성화 서버, B1 기준)
  ```sh
  curl -s -w "\n%{http_code}\n" http://localhost:3108/api/patients
  ```
  기대: 401과 `UNAUTHORIZED` JSON.

- [ ] **C2. 로그인 화면** (활성화 서버)
  ```sh
  curl -s http://localhost:3108/login | grep -E "accounts.google.com/gsi/client|test-client-id"
  ```
  기대: GIS 스크립트 주소와 테스트 Client ID 출력.

- [ ] **C3. 잘못된 토큰 거부** (활성화 서버)
  ```sh
  curl -s -w "\n%{http_code}\n" -H "Content-Type: application/json" -d '{"credential":"invalid"}' http://localhost:3108/auth/google
  ```
  기대: 401 `INVALID_GOOGLE_TOKEN` (네트워크 불가 시에도 동일).

- [ ] **C4. 비활성 로그인 거부** (비활성화 서버, B2 기준)
  ```sh
  curl -s -w "\n%{http_code}\n" -H "Content-Type: application/json" -d '{"credential":"x"}' http://localhost:3109/auth/google
  ```
  기대: 503 `LOGIN_NOT_CONFIGURED`.

- [ ] **C5. SECRET 없는 기동 실패**
  ```sh
  timeout 5 node src/server.ts
  ```
  기대: `SESSION_SECRET` 명시 오류로 exit 1 (포트 점유 오류가 아님).

## D. 브라우저 수동 확인

- [ ] **D1. 실제 구글 로그인 (수동, 보류 가능)**
  실제 `GOOGLE_CLIENT_ID`로 서버를 띄워 `/login`에서 구글 계정으로 로그인하고
  홈에 접근하는 것을 확인한다. Client ID가 없으면 미해결로 보고한다.

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 12 항목이 실제 구현과 일치한다.
- [ ] **E2.** SSOT 개정(1f0ebf9)이 구현 커밋보다 먼저 들어갔다.
- [ ] **E3.** 변경 파일이 Phase 12 스펙·인증 범위(`src/auth.ts`, `src/views/login.ts`,
      `src/app.ts`, `src/routes/pages.ts`, `src/server.ts`, 레이아웃·화면의
      사용자 전달, `src/auth.test.ts`)를 벗어나지 않는다.

## F. Vitest 단위·통합 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. 세션 토큰 단위 테스트**
  라운드트립, 서명 변조 거부, 만료 거부를 검증한다.

- [ ] **F3. ID 토큰 검증 테스트 (mock fetch)**
  성공, aud 불일치, 만료, 발급자 불일치, HTTP 오류를 검증한다.

- [ ] **F4. 활성화·비활성 통합 테스트**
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

## 실행 결과
(작성 시점: 미실행)
