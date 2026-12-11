# Phase 14 검증 — 이메일 회원가입·로그인 (구글 방식 대체)

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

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

- [ ] **B1. 개발 서버 (3100, `.env`의 `SESSION_SECRET`로 기동)**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  curl -s http://localhost:3100/login | grep -E "이메일|비밀번호"
  curl -s http://localhost:3100/signup | grep -E "회원가입|비밀번호"
  ```
  기대: 홈 200, 로그인·가입 폼에 이메일/비밀번호 필드가 보인다.

## C. 가입·로그인 흐름

- [ ] **C1. 가입 → 계정 페이지**
  ```sh
  curl -s -c /tmp/opencode/p14-cookies.txt -o /dev/null -w "%{http_code} %{redirect_url}\n" \
    -d "email=p14-check@example.com&password=p14-test-password" http://localhost:3100/auth/signup
  curl -s -b /tmp/opencode/p14-cookies.txt http://localhost:3100/account | grep "p14-check@example.com"
  ```
  기대: 가입 302 → `/account`, 계정 페이지에 이메일 표시.

- [ ] **C2. 중복 가입·잘못된 비밀번호 거부**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" -d "email=p14-check@example.com&password=p14-test-password" http://localhost:3100/auth/signup
  curl -s -o /dev/null -w "%{http_code}\n" -d "email=p14-check@example.com&password=wrong-password" http://localhost:3100/auth/login
  ```
  기대: 중복 가입 400, 잘못된 비밀번호 로그인 401.

- [ ] **C3. 탈퇴 정리**
  ```sh
  curl -s -b /tmp/opencode/p14-cookies.txt -c /tmp/opencode/p14-cookies.txt -o /dev/null -w "%{http_code} %{redirect_url}\n" \
    -d "password=p14-test-password" http://localhost:3100/account/delete
  ```
  기대: 302 → `/login`, 검사 계정이 삭제되어 실DB에 남지 않는다.

- [ ] **C4. 구글 코드 제거 확인**
  ```sh
  grep -rn "GOOGLE_CLIENT_ID\|gsi/client\|verifyGoogleIdToken\|google_sub" src/ README.md .env.example || echo NONE
  ```
  기대: `NONE` (과거 스펙 문서 제외).

## D. 브라우저 수동 확인

- [ ] **D1. 가입/로그인 화면** — 브라우저에서 `/signup` 가입 → `/account` 표시,
  로그아웃 → `/login` 로그인까지 확인한다. (curl로 대체 확인한 경우 그 사실을 기록)

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 14 항목이 실제 구현과 일치한다.
- [ ] **E2.** SSOT 개정 커밋이 구현 커밋보다 먼저 있다.
- [ ] **E3.** 변경 파일이 Phase 14 범위(인증·계정·폼·문서)에 한정된다.

## F. 자동 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. DB 계정 테스트** — `src/db.test.ts`가 가입/중복/조회/삭제와
  기존 스키마 재구축을 검증한다.

- [ ] **F3. 인증 흐름 테스트** — `src/auth.test.ts`가 scrypt 검증, 가입→쿠키→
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

## 실행 결과
(작성 시점: 미실행)
