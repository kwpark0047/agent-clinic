# Phase 13 구현 계획 — 구글 회원가입·계정 고도화

각 Step은 독립적으로 검증 가능하게 쓰고, 앞 Step이 끝나야 다음 Step으로 간다.

## Step 1. `users` 테이블과 DB 함수

- [ ] `src/db.ts` 스키마에 `users` 테이블 추가 (`google_sub` UNIQUE)
- [ ] `DbUser` 타입과 행 매핑 추가
- [ ] `upsertUserByGoogleProfile(db, profile, nowIso)` (가입/갱신, `isNewUser` 반환)
- [ ] `getUserById(db, id)`, `deleteUserById(db, id)` 추가

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건. (동작 검증은 Step 5 테스트에서 수행)

## Step 2. 인증 토큰 고도화

- [ ] `src/auth.ts`: `SessionUser.picture?` 추가, tokeninfo `picture` 읽기
- [ ] `email_verified`가 `true`/`"true"`가 아니면 거부
- [ ] `createSessionToken(..., userId?)`와 `readSessionUser` 반환값에 `userId` 포함

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 3. 레이아웃 사용자 표시와 계정 페이지

- [ ] `src/views/layout.ts`: `userEmail` → 사용자 객체 `{ email, name, picture }`,
      사진·이름·계정 링크·로그아웃 표시
- [ ] `src/views/home.ts`, `patient-form.ts`, `patient-detail.ts`, `not-found.ts`,
      `server-error.ts`, `login.ts`가 사용자 객체를 전달하도록 갱신
- [ ] `src/views/account.ts` 신규: 내 정보 `dl` + 회원탈퇴 폼
- [ ] `public/style.css`에 `.nav-avatar` 규칙 추가

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 4. 라우트·가드 연결

- [ ] `src/app.ts`: 가드가 `userId`로 DB 사용자를 검증하도록 변경, 화면에 사용자 객체 전달
- [ ] `src/routes/pages.ts`: `POST /auth/google` upsert + `userId` 쿠키 + `isNewUser` 응답
- [ ] GIS 콜백: `isNewUser`이면 `/account`로 이동
- [ ] `GET /account`, `POST /account/delete` 추가 (비활성 모드는 503 안내)

**검증**

```sh
npm run typecheck
npm test
```

**완료 조건:** 기존 테스트를 갱신한 뒤 전체 통과.

## Step 5. 테스트 추가·갱신

- [ ] `src/db.test.ts`: users upsert 가입/갱신/조회/삭제 테스트
- [ ] `src/auth.test.ts`: tokeninfo mock에 `email_verified` 반영, 거부 케이스 추가
- [ ] 통합 테스트: 가입(`isNewUser`) → 계정 페이지 → 재로그인 갱신 → 탈퇴 → 세션 무효
- [ ] Phase 12 통합 테스트 중 쿠키 직접 발급 케이스를 DB 사용자 흐름에 맞게 갱신

**검증**

```sh
npm run typecheck
npm test
```

**완료 조건:** 타입 에러 0건, 전체 테스트 통과.

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4 → Step 5 (전부 순차, 같은 파일을 만지는 구간이 대부분)

## 진행 상태

- [ ] Step 1. `users` 테이블과 DB 함수
- [ ] Step 2. 인증 토큰 고도화
- [ ] Step 3. 레이아웃 사용자 표시와 계정 페이지
- [ ] Step 4. 라우트·가드 연결
- [ ] Step 5. 테스트 추가·갱신
