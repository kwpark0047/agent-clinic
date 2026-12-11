# Phase 14 검증 — 이메일 회원가입·로그인 (구글 방식 대체)

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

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

- [x] **B1. 개발 서버 (3100, `.env`의 `SESSION_SECRET`로 기동)**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  curl -s http://localhost:3100/login | grep -E "이메일|비밀번호"
  curl -s http://localhost:3100/signup | grep -E "회원가입|비밀번호"
  ```
  기대: 홈 200, 로그인·가입 폼에 이메일/비밀번호 필드가 보인다.

## C. 가입·로그인 흐름

- [x] **C1. 가입 → 계정 페이지**
  ```sh
  curl -s -c /tmp/opencode/p14-cookies.txt -o /dev/null -w "%{http_code} %{redirect_url}\n" \
    -d "email=p14-check@example.com&password=p14-test-password" http://localhost:3100/auth/signup
  curl -s -b /tmp/opencode/p14-cookies.txt http://localhost:3100/account | grep "p14-check@example.com"
  ```
  기대: 가입 302 → `/account`, 계정 페이지에 이메일 표시.

- [x] **C2. 중복 가입·잘못된 비밀번호 거부**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -d "email=p14-check@example.com&password=p14-test-password" http://localhost:3100/auth/signup
  curl -s -o /dev/null -w "%{http_code}\n" -d "email=p14-check@example.com&password=wrong-password" http://localhost:3100/auth/login
  ```
  기대: 중복 가입 400, 잘못된 비밀번호 로그인 401.

- [x] **C3. 탈퇴 정리**
  ```sh
  curl -s -b /tmp/opencode/p14-cookies.txt -c /tmp/opencode/p14-cookies.txt -o /dev/null -w "%{http_code} %{redirect_url}\n" \
    -d "password=p14-test-password" http://localhost:3100/account/delete
  ```
  기대: 302 → `/login`, 검사 계정이 삭제되어 실DB에 남지 않는다.

- [x] **C4. 구글 코드 제거 확인**
  ```sh
  grep -rn "GOOGLE_CLIENT_ID\|gsi/client\|verifyGoogleIdToken\|google_sub" src/ README.md .env.example || echo NONE
  ```
  기대: `GOOGLE_CLIENT_ID`·GIS·토큰 검증 코드 없음 (과거 스펙 문서 제외).
  기존 스키마 감지용 `google_sub` 참조는 `src/db.ts` 마이그레이션과
  `src/db.test.ts` 픽스처에만 남는다.

## D. 브라우저 수동 확인

- [x] **D1. 가입/로그인 화면** — 브라우저에서 `/signup` 가입 → `/account` 표시,
  로그아웃 → `/login` 로그인까지 확인한다. (curl로 대체 확인한 경우 그 사실을 기록)

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 14 항목이 실제 구현과 일치한다.
- [x] **E2.** SSOT 개정 커밋이 구현 커밋보다 먼저 있다.
- [x] **E3.** 변경 파일이 Phase 14 범위(인증·계정·폼·문서)에 한정된다.

## F. 자동 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. DB 계정 테스트** — `src/db.test.ts`가 가입/중복/조회/삭제와
  기존 스키마 재구축을 검증한다.

- [x] **F3. 인증 흐름 테스트** — `src/auth.test.ts`가 scrypt 검증, 가입→쿠키→
  계정 페이지, 중복 가입 거부, 잘못된 비밀번호 거부, 탈퇴 후 쿠키 무효화를 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 기존 DB에서 `google_sub` NOT NULL 오류 | 스키마 재구축 감지(PRAGMA)가 동작하는지 |
| 가입해도 로그인 유지가 안 됨 | 쿠키 발급·서명 검증, `SESSION_SECRET` 일치 여부 |
| 503 `LOGIN_NOT_CONFIGURED` | 서버 기동 시 `SESSION_SECRET` 설정 여부 (`.env` 자동로드 포함) |
| 중복 가입이 허용됨 | 이메일 UNIQUE와 `createUserByEmail` 선행 조회 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되고, `src/`에 구글 인증 코드가 남아 있지 않아야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| A3 | 통과 | `package.json`/`package-lock.json` diff 없음 (의존성 추가 없음) |
| B1 | 통과 | 미인증 `GET /` → 302 `/login` (가드 활성화), `/login`·`/signup` 폼에 이메일/비밀번호 필드 표시 |
| C1 | 통과 | 가입 `SIGNUP 302 -> /account`, 계정 페이지에 이메일·가입일·마지막 로그인 표시 |
| C2 | 통과 | 중복 가입 400 "이미 가입된 이메일입니다.", 잘못된 비밀번호 401 "이메일 또는 비밀번호가 올바르지 않습니다." |
| C3 | 통과 | 비밀번호 확인 탈퇴 302 → `/login`, 실DB `users` 행 수 0 (검사 계정 잔존 없음) |
| C4 | 통과 | `GOOGLE_CLIENT_ID`·`gsi/client`·`verifyGoogleIdToken`이 `src/`·README·`.env.example`에 없음. `google_sub`는 마이그레이션 감지(`db.ts`)와 테스트 픽스처에만 존재 |
| D1 | 통과 (curl 대체) | 브라우저 대신 curl 쿠키 흐름으로 가입→계정→로그아웃→오인 비밀번호→로그인→탈퇴 전수 확인 |
| E1 | 통과 | roadmap Phase 14 체크 및 완료 상태 반영 (본 커밋) |
| E2 | 통과 | SSOT 개정 커밋(3fe509f)이 구현 커밋보다 먼저 있음 |
| E3 | 통과 | 변경 파일은 Phase 14 인증·계정·폼·문서 범위에 한정 |
| F1 | 통과 | `npm test` → 7 files, 90 tests passed |
| F2 | 통과 | `db.test.ts` users: 생성/중복 거부/조회/수정/삭제 + 구 스키마 재구축 |
| F3 | 통과 | `auth.test.ts`: scrypt·세션·가드·가입/로그인/탈퇴 흐름 |
