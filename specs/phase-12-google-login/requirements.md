# Phase 12 요구사항 — 구글 로그인

## 목표

Google Identity Services(ID 토큰) 로그인을 추가해, 로그인 활성화 시 모든
페이지와 API를 인증된 세션으로 보호하고 로그아웃으로 세션을 만료시킨다.

## 확정 결정 (2026-12-11, 사용자 승인)

1. **SSOT 개정 선행** — `specs/non-goals.md`의 로그인 금지를 해제 기록하고,
   `specs/tech-stack.md`에 인증 허용 범위·환경변수를, `specs/mission.md`에
   예외를 먼저 기록했다 (커밋 `1f0ebf9` "docs: record google login decision").
   계정 DB·다중 사용자·권한 관리는 계속 범위 밖이다.
2. **방식: GIS ID 토큰 검증** — 로그인 페이지의 Google 버튼이 발급한 ID 토큰을
   서버가 검증하고, `node:crypto` HMAC 서명 쿠키 세션을 발급한다.
   새 의존성은 추가하지 않는다 (내장 `fetch` + `node:crypto`).
3. **보호 범위: 전체** — 로그인 활성화 시 모든 페이지와 API에 인증을 요구한다.
4. **환경변수 정책** — `GOOGLE_CLIENT_ID`가 없으면 로그인은 비활성이고 앱은
   기존 로컬 모드로 동작한다. `SESSION_SECRET`이 없으면 서버가 기동 실패한다.

## 이번 Phase 범위 (In Scope)

1. **인증 모듈 (`src/auth.ts`)**
   - `AuthConfig` 타입: `{ googleClientId?, sessionSecret?, fetchFn? }`.
     `fetchFn`은 토큰 검증 테스트를 위한 주입 지점이며 기본값은 전역 `fetch`다.
   - `authEnabled(auth)`: Client ID와 Session Secret이 모두 있을 때만 `true`.
   - `verifyGoogleIdToken(idToken, auth)`: `fetchFn`으로
     `https://oauth2.googleapis.com/tokeninfo?id_token=...`를 조회하고
     `iss`(`https://accounts.google.com` 또는 `accounts.google.com`),
     `aud`(설정한 Client ID와 일치), `exp`(현재 시각 이후), `sub`, `email`을
     모두 확인한다. 하나라도 어긋나면 `undefined`를 반환한다.
   - `createSessionToken(user, secret, nowSec?)`: `{sub, email, name, exp}`
     페이로드를 base64url로 인코딩하고 HMAC-SHA256으로 서명한다.
     만료는 발급 후 24시간이다.
   - `readSessionUser(cookieHeader, secret, nowSec?)`: `session` 쿠키를 찾아
     서명을 `timingSafeEqual`로 비교하고 만료를 확인해 사용자 또는
     `undefined`를 반환한다.
   - 세션 쿠키 헤더 생성/삭제 헬퍼.
2. **로그인 화면 (`src/views/login.ts`)**
   - 활성화 상태: GIS 스크립트(`accounts.google.com/gsi/client`, tech-stack에
     기록한 예외 — 로그인 페이지에서만 외부 로드)와 버튼 컨테이너,
     ID 토큰을 `POST /auth/google`로 보낸 뒤 `/`로 이동하는 인라인 콜백.
   - 비활성 상태: `GOOGLE_CLIENT_ID`/`SESSION_SECRET` 설정 안내 문구.
3. **헤더 로그인 표시 (`src/views/layout.ts`)**
   - `layout()` 옵션에 `userEmail`을 추가한다. 있으면 이메일을 이스케이프해
     보여주고 로그아웃 폼을, 없으면 "로그인" 링크를 네비게이션에 표시한다.
   - 각 화면(홈, 접수 폼, 상세, 오류)은 현재 세션 사용자를 레이아웃에 전달한다.
4. **라우트와 보호 (`src/app.ts`, `src/routes/pages.ts`)**
   - `createApp(db, auth = {})`, `createPagesRoute(db, auth)`로 인증 설정을 주입한다.
   - 보호 미들웨어: 로그인이 활성화된 경우에만 동작하며 `/login`, `/auth/*`,
     `/pico.min.css`, `/style.css`는 통과시킨다. 미인증 페이지 접근은
     `302 /login`으로, 미인증 `/api/*` 접근은 401 JSON으로 막는다.
   - `GET /login`: 활성화 시 200 로그인 화면, 비활성 시 503 안내 화면.
   - `POST /auth/google`: JSON `{ credential }`을 받는다. 비활성이면 503,
     JSON이 틀렸거나 credential이 없으면 400, 토큰 검증 실패면 401
     (`INVALID_GOOGLE_TOKEN`), 성공하면 세션 쿠키와 함께
     `{ success: true, data: { email } }`를 반환한다.
   - `POST /auth/logout`: 세션 쿠키를 지우고 `302 /login`으로 보낸다.
5. **서버 환경변수 (`src/server.ts`)**
   - `SESSION_SECRET`이 없으면 명시 오류 메시지로 기동 실패한다.
   - `GOOGLE_CLIENT_ID`가 있으면 로그인 활성화 상태로 앱을 만든다.
6. **테스트 (`src/auth.test.ts`)**
   - 토큰 발급/검증 라운드트립, 서명 변조 거부, 만료 거부.
   - mock `fetchFn`으로 토큰 검증 성공과 `aud` 불일치·만료·발급자 불일치·
     HTTP 오류 거부.
   - 활성화 통합: 미인증 302/401, 로그인 흐름(쿠키 발급→인증 접근),
     로그아웃. 비활성 통합: 기존 로컬 동작 유지, `/login` 503,
     `POST /auth/google` 503.

## 화면·API 명세

| 경로 | 활성화 | 비활성 |
| --- | --- | --- |
| `GET /login` | 200, GIS 버튼 화면 | 503, 설정 안내 화면 |
| `POST /auth/google` | 200 + 세션 쿠키 / 401 `INVALID_GOOGLE_TOKEN` / 400 잘못된 본문 | 503 `LOGIN_NOT_CONFIGURED` |
| `POST /auth/logout` | 302 `/login`, 쿠키 삭제 | 302 `/login` |
| 보호 대상 전체 경로 | 미인증 시 페이지 302 `/login`, `/api/*` 401 `UNAUTHORIZED` | 기존 동작 그대로 |

응답 JSON은 기존 계약(`{ success, data }` /
`{ success: false, error: { code, message } }`)을 따른다.

## 데이터

- DB 스키마 변경 없음. 사용자 테이블을 만들지 않는다.
- 세션은 무상태 서명 쿠키 하나이며 페이로드는 `sub, email, name, exp`다.
- 쿠키 속성: `HttpOnly; Path=/; SameSite=Lax; Max-Age=86400`.
  로컬 HTTP 전제이므로 `Secure`는 붙이지 않는다.

## 비기능 요구사항

- 새 의존성을 추가하지 않는다. 검증은 내장 `fetch`, 서명은 `node:crypto`만 쓴다.
- 토큰 검증 실패 사유(발급자, aud, 만료 등)는 클라이언트에 상세히 노출하지 않는다.
- GIS 스크립트는 로그인 페이지에서만 로드한다. 나머지 화면의 오프라인 동작은 유지한다.
- TypeScript `strict` 타입 에러 0건, `any`로 우회하지 않는다.
- 테스트는 네트워크를 호출하지 않는다 (mock `fetchFn` 주입).
- 실제 구글 토큰으로의 검증은 실제 `GOOGLE_CLIENT_ID`가 필요하므로,
  이 Phase의 자동 검증 범위 밖의 수동 확인 항목으로 분리해 보고한다.

## 제외 범위 (Out of Scope)

- 계정 DB, 회원가입, 권한(role)·관리자 기능 (non-goals 유지)
- 다른 소셜 로그인 제공자, 비밀번호 로그인
- 세션 저장소(서버 메모리/DB), 리프레시 토큰
- Phase 10(핵심 경로 테스트)·Phase 11(MVP 마무리) — Phase 12 완료 후 진행

## 수용 기준

1. **Given** 로그인이 활성화됐을 때, **When** 미인증 상태로 `GET /`를 요청하면,
   **Then** `302`로 `/login`에 도달한다.
2. **Given** 로그인이 활성화됐을 때, **When** 미인증 상태로 `GET /api/patients`를 요청하면,
   **Then** 401 `UNAUTHORIZED` JSON이 반환된다.
3. **Given** `GET /login`을 열면, **When** 화면이 렌더링되면,
   **Then** GIS 버튼과 클라이언트 콜백이 포함된다.
4. **Given** 유효한 ID 토큰을 `POST /auth/google`로 보내면,
   **When** 검증이 성공하면, **Then** 세션 쿠키가 발급되고 이후 보호 경로에
   접근할 수 있다. `aud` 불일치·만료·발급자 불일치 토큰은 401이다.
5. **Given** 로그아웃하면, **When** `POST /auth/logout`을 보내면,
   **Then** 쿠키가 삭제되고 `/login`으로 이동한다.
6. **Given** `GOOGLE_CLIENT_ID`가 없을 때, **When** 앱을 실행하면,
   **Then** 기존 로컬 모드로 동작하고 `/login`은 503 안내를 보인다.
7. **Given** `SESSION_SECRET`이 없을 때, **When** 서버를 기동하면,
   **Then** 명시 오류로 기동 실패한다.
8. **Given** 저장소를 새로 받았을 때, **When** `npm run typecheck && npm test`를
   실행하면, **Then** 타입 에러 0건이고 전체 테스트가 통과한다.
