# Phase 14 요구사항 — 이메일 회원가입·로그인 (구글 방식 대체)

## 목표

Phase 12·13의 구글 로그인·회원가입(GIS ID 토큰)을 전면 삭제하고, 이메일·비밀번호
회원가입·로그인으로 교체한다. 외부 인증 서비스 없이 로컬에서 완결되게 한다.

- 결정 근거: [tech-stack.md](../../tech-stack.md) Phase 14 결정 기록,
  [non-goals.md](../../non-goals.md) 6절 개정 기록 (2026-12-11 사용자 지시)

## 이번 Phase 범위 (In Scope)

1. **계정 저장 (`src/db.ts`)**
   - `users` 스키마: `id`, `email`(UNIQUE), `password_hash`, `password_salt`,
     `name`(NULL 허용), `created_at`, `last_login_at`.
   - 기존 DB의 Phase 13 스키마(`google_sub` 등) 감지 시 테이블을 재구축한다.
     실제 구글 계정으로 등록된 사용자는 없으므로(로그인 활성화 전) 기존 행은
     비밀번호 없는 휴면 행으로 이관한다.
   - `createUserByEmail(db, {email, passwordHash, passwordSalt, name}, nowIso)`:
     중복 이메일이면 `undefined`를 반환한다.
   - `getUserByEmail(db, email)`, `getUserById(db, id)`(유지),
     `touchLastLogin(db, id, nowIso)`, `deleteUserById(db, id)`(유지).
2. **비밀번호·세션 (`src/auth.ts`)**
   - `node:crypto` scrypt로 해시한다 (`createPasswordCredentials(password)` →
     `{salt, hash}`, `verifyPassword(password, salt, hash)` 상수 시간 비교).
   - 세션 쿠키는 Phase 12·13과 같은 HMAC 서명 방식을 유지하되 payload를
     `{userId, email, exp}`로 바꾼다.
   - `verifyGoogleIdToken`과 토큰 조회 코드를 삭제한다.
3. **화면·라우트 (`src/routes/pages.ts`, `src/views/login.ts`, `src/views/signup.ts`)**
   - `GET /signup`: 이메일·비밀번호 폼 (항상 200).
   - `POST /auth/signup`: 폼 본문. 검증 실패(이메일 형식, 비밀번호 8자 미만)는
     400 폼 재렌더링(오류 문구+이메일 유지), 중복 이메일도 400. 성공 시 계정을
     만들고 세션 쿠키를 발급해 `/account`로 302 리다이렉트한다.
   - `GET /login`: 이메일·비밀번호 폼 (항상 200).
   - `POST /auth/login`: 성공 시 마지막 로그인 시각을 갱신하고 쿠키를 발급해
     `/`로 302. 실패 시 401 폼 재렌더링(일반 오류 문구, 존재 여부 노출 없음).
   - `POST /account/delete`: 비밀번호 확인 후 탈퇴한다 (확인 실패 401/400 재렌더링).
   - 세션 시크릿이 없으면 두 POST 모두 503 `LOGIN_NOT_CONFIGURED`.
4. **보호·표시 유지**
   - 가드는 기존과 같다 (활성화 시 미인증 → `/login`, API → 401). 헤더 표시에서
     사진(아바타)을 제거하고 이름/이메일을 보여준다.
   - `GOOGLE_CLIENT_ID`를 서버·문서(`README.md`, `.env.example`)에서 제거한다.
     `SESSION_SECRET` 필수 기동 정책은 유지한다.

## 비기능 요구사항

- 새 의존성을 추가하지 않는다 (`node:crypto` 내장만 사용).
- 비밀번호 평문은 저장·로그·응답에 포함하지 않는다.
- 비밀번호 해시는 솔트당 1회 scrypt이며, 검증은 상수 시간 비교를 쓴다.
- 기존 환자·처방 데이터와 스키마는 변경하지 않는다 (계정과 분리 유지).

## 제외 범위 (Out of Scope)

- 비밀번호 재설정·계정 복구, 이메일 인증 메일 발송
- 권한(role)·다중 사용자 협업, 환자 데이터의 계정별 분리
- 소셜 로그인(구글 포함) 재도입

## 수용 기준

1. **Given** 가입 폼에 유효한 이메일·비밀번호를 입력하면, **When** 제출하면,
   **Then** 계정이 생성되고 로그인 상태로 계정 페이지가 열린다.
2. **Given** 같은 이메일로 재가입하면, **When** 제출하면,
   **Then** 400과 중복 오류가 표시되고 새 계정이 생기지 않는다.
3. **Given** 가입한 계정으로 로그인하면, **When** 제출하면, **Then** 세션 쿠키가
   발급되고 전체 흐름을 이용할 수 있다. 잘못된 비밀번호는 401 일반 오류다.
4. **Given** 로그인 상태일 때, **When** 비밀번호를 확인해 탈퇴하면,
   **Then** 계정이 삭제되고 기존 쿠키는 즉시 무효가 된다.
5. **Given** 코드베이스를 검색하면, **When** 구글 관련 식별자를 찾으면,
   **Then** `src/`와 실행 문서에 GIS·토큰 검증·`GOOGLE_CLIENT_ID`가 남아 있지 않다.
6. **Given** `npm run typecheck && npm test`를 실행하면, **Then** 에러 0건이고
   전체 테스트가 통과한다.
