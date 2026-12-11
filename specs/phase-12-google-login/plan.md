# Phase 12 구현 계획 — 구글 로그인

## Step 1. 인증 모듈 작성
- [ ] `src/auth.ts`에 `AuthConfig`, `authEnabled`, `verifyGoogleIdToken`
      (tokeninfo 조회 + iss/aud/exp/sub/email 확인, `fetchFn` 주입 가능),
      `createSessionToken`/`readSessionUser` (HMAC 서명, 만료 24시간),
      세션 쿠키 헤더 헬퍼 구현

**검증**
```sh
npm run typecheck
```

**완료 조건:** 타입 에러 없이 모듈이 컴파일된다.

## Step 2. 로그인 화면과 헤더 표시
- [ ] `src/views/login.ts`에 `loginPage(auth)` 작성 (활성화: GIS 스크립트·버튼·
      콜백 / 비활성: 설정 안내)
- [ ] `src/views/layout.ts`에 `userEmail` 옵션 추가 (이메일 이스케이프,
      로그인 링크 또는 이메일+로그아웃 폼)
- [ ] 홈·접수 폼·상세·오류 화면이 현재 사용자를 레이아웃에 전달

**검증**
```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건, 기존 화면 테스트의 문자열 계약이 유지된다.

## Step 3. 보호 미들웨어와 로그인 라우트 연결
- [ ] `src/app.ts`: `createApp(db, auth = {})`로 바꾸고 보호 미들웨어 추가
      (활성화 시에만 동작, `/login`·`/auth/*`·정적 CSS 통과, 페이지 302·API 401)
- [ ] `src/routes/pages.ts`: `createPagesRoute(db, auth)`로 바꾸고
      `GET /login`, `POST /auth/google`, `POST /auth/logout` 구현
- [ ] `src/server.ts`: `SESSION_SECRET` 필수 검사(없으면 기동 실패),
      `GOOGLE_CLIENT_ID`를 인증 설정으로 전달

**검증**
```sh
npm run typecheck
npm test
```

**완료 조건:** 기존 테스트가 그대로 통과하고, 활성화 서버에서 미인증 접근이 막힌다.

## Step 4. 테스트 작성
- [ ] `src/auth.test.ts`에 토큰 라운드트립·변조·만료 테스트 작성
- [ ] mock `fetchFn`으로 검증 성공 및 aud/exp/iss/HTTP 오류 거부 테스트 작성
- [ ] 활성화 통합 테스트 (미인증 302/401, 로그인→쿠키→접근, 로그아웃) 작성
- [ ] 비활성 통합 테스트 (로컬 모드 유지, `/login` 503, 로그인 POST 503) 작성

**검증**
```sh
npm test
npm run typecheck
```

**완료 조건:** 전체 테스트 통과, 타입 에러 0건.

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4. 각 Step이 끝나야 다음 Step으로 간다.
`src/routes/pages.ts`와 `src/app.ts`를 함께 고치는 Step 3은 순차 작업이다.

## 진행 상태

- [ ] Step 1. 인증 모듈 작성
- [ ] Step 2. 로그인 화면과 헤더 표시
- [ ] Step 3. 보호 미들웨어와 로그인 라우트 연결
- [ ] Step 4. 테스트 작성
