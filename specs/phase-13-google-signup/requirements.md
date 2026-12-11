# Phase 13 요구사항 — 구글 회원가입·계정 고도화

## 목표

Phase 12의 무상태 구글 로그인 세션을 계정 기반으로 고도화한다. 구글 첫 로그인이
`users` 테이블에 계정을 자동 등록(회원가입)하고, 이후 로그인은 정보를 갱신하며,
세션은 DB 사용자로 검증해 탈퇴 시 즉시 무효가 된다.

- 결정 근거: SSOT 개정 커밋(`docs: record google signup decision`) 참조.
  [non-goals.md](../non-goals.md) 6절 개정 기록, [tech-stack.md](../tech-stack.md) 결정 기록 (Phase 13).

## 이번 Phase 범위 (In Scope)

1. **사용자 테이블 (`src/db.ts`)**

   ```sql
   CREATE TABLE IF NOT EXISTS users (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     google_sub TEXT NOT NULL UNIQUE,
     email TEXT NOT NULL,
     name TEXT,
     picture TEXT,
     created_at TEXT NOT NULL,
     last_login_at TEXT NOT NULL
   );
   ```

   - 기존 DB 파일에도 `CREATE IF NOT EXISTS`로 추가한다. 마이그레이션 도구는 만들지 않는다.
   - `upsertUserByGoogleProfile(db, profile, nowIso)`:
     `google_sub`로 조회해 없으면 INSERT(`isNewUser: true`), 있으면 이메일·이름·사진과
     `last_login_at`을 갱신해 반환한다(`isNewUser: false`).
   - `getUserById(db, id)`, `deleteUserById(db, id)` (삭제 행 수 > 0이면 `true`).
   - 사용자 타입 `DbUser { id, googleSub, email, name, picture, createdAt, lastLoginAt }`
     (`name`/`picture`는 없을 수 있어 `string | null`).

2. **인증 토큰 고도화 (`src/auth.ts`)**
   - `SessionUser`에 `picture?: string`을 추가한다. tokeninfo 응답의 `picture`를 읽되,
     문자열이 아니면 넣지 않는다.
   - `email_verified`가 `true` 또는 `"true"`가 아니면 토큰을 거부한다.
   - 세션 토큰 페이로드에 `userId`(DB 사용자 ID)를 포함한다.
     `createSessionToken(user, secret, nowSeconds?, userId?)`,
     `readSessionUser(...)` 반환 타입에 `userId?: number`를 더한다.
   - Phase 12 이전 쿠키(`userId` 없음)는 DB 검증 단계에서 미인증으로 처리한다.

3. **로그인·가입 플로우 (`src/routes/pages.ts`)**
   - `POST /auth/google` 성공 시 검증된 프로필로 `users`를 upsert하고,
     `userId`를 포함한 세션 쿠키를 발급한다. 응답은
     `{ success: true, data: { email, userId, isNewUser } }`.
   - 로그인 페이지의 GIS 콜백은 `isNewUser`이면 `/account`(가입 완료 안내)로,
     아니면 `/`로 이동한다.
   - 비활성 모드(환경변수 미설정) 동작은 Phase 12 그대로다 (보호 끔, `/login` 503 안내).

4. **DB 검증 가드와 헤더 표시 (`src/app.ts`, `src/views/layout.ts`)**
   - 활성화 모드 가드는 세션의 `userId`로 `getUserById`를 조회해 사용자가 있을 때만 통과시킨다.
     탈퇴한 사용자의 기존 쿠키는 즉시 미인증이 된다 (페이지 → `/login`, API → 401).
   - 레이아웃은 `userEmail` 대신 사용자 객체 `{ email, name, picture }`를 받는다.
     사진이 있으면 `img.nav-avatar`를, 이름이 있으면 `이름 (이메일)`, 없으면 이메일을 표시하고
     `계정` 링크와 로그아웃 폼을 함께 보인다. 사용자 입력은 모두 이스케이프한다.
   - 홈·접수 폼·상세·오류 페이지·로그인 페이지가 같은 사용자 객체를 레이아웃에 전달한다.

5. **계정 페이지와 회원탈퇴 (`src/views/account.ts`, `src/routes/pages.ts`)**
   - `GET /account`: 이름·이메일·가입일·마지막 로그인 시각을 표시하고 회원탈퇴 폼을 보인다
     (비활성 모드에서는 로그인 안내 503).
   - `POST /account/delete`: 본인 계정을 삭제하고 세션 쿠키를 지운 뒤 `/login`으로 보낸다.
   - 환자·처방 데이터는 계정과 분리한다. 탈퇴해도 기존 진료 기록은 남는다.

6. **테스트**
   - `src/db.test.ts`: upsert 가입/재로그인 갱신, `getUserById`, 삭제.
   - `src/auth.test.ts`: `email_verified` 거부, `picture` 캡처, `userId` 토큰 왕복,
     가입→계정 페이지→탈퇴→세션 무효 통합 흐름, 기존 mock 픽스처에 `email_verified` 반영.

## 비기능 요구사항

- 새 런타임 의존성을 추가하지 않는다 (`node:sqlite`, `fetch`, `node:crypto` 내장만 사용).
- SQL은 `?` 바인딩만 사용한다. `any`로 풀지 않는다.
- 프로필 사진은 구글 호스팅 이미지를 헤더와 계정 페이지에서만 로드한다 (tech-stack 예외 기록).
- 테스트는 `:memory:` DB와 mock `fetchFn`만 사용해 실제 구글과 실DB에 닿지 않는다.

## 제외 범위 (Out of Scope)

- 권한(role)·관리자 기능, 사용자 목록 페이지
- 환자 데이터와 계정의 연결(소유자 개념), 팀 공유
- 비밀번호 로그인·계정 복구·이메일 변경 절차
- Phase 12 D1(실제 구글 로그인 수동 확인) — 실제 Client ID 필요. 본 Phase에서도 분리해 보고한다.

## 수용 기준

1. **Given** 활성화된 서버에 계정이 없을 때, **When** 구글 로그인을 하면,
   **Then** `users`에 행이 생기고 가입 완료 안내(`/account`)로 이동한다.
2. **Given** 이미 가입된 계정일 때, **When** 다시 로그인하면,
   **Then** 같은 사용자 행의 이름·사진·마지막 로그인만 갱신되고 가입일은 유지된다.
3. **Given** `email_verified`가 아닌 토큰일 때, **When** 로그인을 시도하면,
   **Then** 401로 거부되고 사용자 행이 생기지 않는다.
4. **Given** 로그인한 사용자일 때, **When** 아무 페이지를 열면,
   **Then** 헤더에 이름·이메일(사진 포함 가능)과 계정 링크가 보인다.
5. **Given** 로그인한 사용자일 때, **When** 회원탈퇴하면,
   **Then** 계정이 삭제되고 이전 세션 쿠키로는 어떤 페이지도 열리지 않는다.
6. **Given** 미인증 상태일 때, **When** `/account`에 접근하면,
   **Then** `/login`으로 리다이렉트된다.
7. **Given** 저장소를 새로 받았을 때, **When** `npm run typecheck`와 `npm test`를 실행하면,
   **Then** 타입 에러 0건이고 전체 테스트가 통과한다.

## 변경 기록

- 2026-12-11: 사용자 요청으로 회원가입 전용 화면(`/signup`)을 추가한다. 로그인과 같은
  구글 버튼을 쓰되 "처음 로그인하면 자동으로 회원가입됩니다"를 안내하는 별도 화면이며,
  네비게이션에 회원가입 링크를 둔다. 자동 가입·세션·계정 흐름은 이 문서의 기존 결정을 따른다.
