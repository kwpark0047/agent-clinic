# Phase 14 구현 계획 — 이메일 회원가입·로그인 (구글 방식 대체)

## Step 1. 계정 저장소 (`src/db.ts`)
- [x] `users` 스키마를 이메일·비밀번호 해시 구조로 교체하고 기존 스키마 감지 시 재구축한다.
- [x] `createUserByEmail`, `getUserByEmail`, `touchLastLogin`을 추가한다.

**검증**
```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 2. 비밀번호·세션 (`src/auth.ts`)
- [x] scrypt 해시/검증 헬퍼를 구현하고 구글 토큰 검증 코드를 삭제한다.
- [x] 세션 payload를 `{userId, email, exp}`로 바꾼다.

**검증**
```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건, `src/auth.ts`에 구글 참조 없음.

## Step 3. 폼 화면과 라우트
- [x] `src/views/login.ts`, `src/views/signup.ts`를 이메일·비밀번호 폼으로 교체한다.
- [x] `src/routes/pages.ts`에 로그인/가입/탈퇴(비밀번호 확인) 처리를 구현한다.
- [x] 레이아웃에서 아바타 사진을 제거하고 `src/server.ts`의 구글 설정을 제거한다.

**검증**
```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 4. 테스트 갱신
- [x] `src/auth.test.ts`를 이메일 가입/로그인 흐름 테스트로 교체한다.
- [x] `src/db.test.ts`의 users 테스트를 새 스키마에 맞춘다.

**검증**
```sh
npm test
```

**완료 조건:** 전체 테스트 통과.

## Step 5. 문서·환경 정리와 완료 기록
- [x] `README.md`, `.env.example`에서 `GOOGLE_CLIENT_ID`를 제거한다.
- [x] `specs/roadmap.md` Phase 14 완료를 표시한다.

**검증**
```sh
grep -rn "GOOGLE_CLIENT_ID\|gsi/client\|verifyGoogleIdToken" src/ README.md .env.example
```

**완료 조건:** 검색 결과 없음.

## 작업 순서 요약
Step 1 → Step 2 → Step 3 → Step 4 → Step 5 (전부 순차, 같은 파일을 만지는 구간이 섞여 있음)

## 진행 상태
- [x] Step 1. 계정 저장소
- [x] Step 2. 비밀번호·세션
- [x] Step 3. 폼 화면과 라우트
- [x] Step 4. 테스트 갱신
- [x] Step 5. 문서·환경 정리와 완료 기록
