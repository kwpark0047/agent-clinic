# Phase 13 검증 — 구글 회원가입·계정 고도화

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

실제 구글 로그인(D1)은 실제 `GOOGLE_CLIENT_ID`가 필요하므로 분리해 보고한다.
필수 항목은 A~C, E, F이며, D1만 보류된다.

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
  git diff --stat HEAD -- package.json package-lock.json
  ```
  기대: 의존성 파일 diff가 없다.

## B. 서버 기동

- [ ] **B1. 활성화 모드 one-shot 서버 (3199)**
  ```sh
  SESSION_SECRET=test-secret GOOGLE_CLIENT_ID=test-client-id PORT=3199 node src/server.ts
  ```
  기대: 기동 오류 없이 접속 URL 로그 출력.

- [ ] **B2. 비활성 모드 개발 서버 (3100)**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  ```
  기대: `200` (로컬 개방 모드 유지).

## C. 화면·API 계약

- [ ] **C1. 미인증 `/account` 차단 (활성화 모드)**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3199/account
  ```
  기대: `302`와 `/login`으로의 리다이렉트.

- [ ] **C2. 잘못된 자격 증명 거부 (활성화 모드)**
  ```sh
  curl -s -X POST -H "content-type: application/json" -d '{"credential":"invalid-token"}' http://localhost:3199/auth/google
  ```
  기대: 401 `INVALID_GOOGLE_TOKEN` (사용자 행이 생기지 않음은 F에서 검증).

- [ ] **C3. 비활성 모드 `/account` 안내**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/account
  ```
  기대: `503` (로그인 설정 안내 페이지).

## D. 브라우저 수동 확인

- [ ] **D1. 실제 구글 로그인으로 가입·재로그인·탈퇴 확인 (보류 가능)**
  실제 `GOOGLE_CLIENT_ID`를 발급받아 로그인 활성화 모드로 실행하고
  가입(`/account` 안내), 헤더 이름·사진 표시, 회원탈퇴 후 세션 무효화를 확인한다.
  Client ID가 없으면 미해결로 분리 보고한다.

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 13 항목이 실제 구현과 일치한다.
- [ ] **E2.** SSOT 개정(계정 DB 허용 기록)이 구현보다 먼저 커밋됐다.
- [ ] **E3.** 변경 파일이 Phase 13 스펙·인증 범위(`src/auth.ts`, `src/db.ts`,
      `src/app.ts`, `src/routes/pages.ts`, `src/views/`, `public/style.css`, 테스트)를 벗어나지 않는다.

## F. Vitest 단위·통합 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. users DB 테스트**
  가입 upsert, 재로그인 갱신(가입일 유지·마지막 로그인 갱신), 조회, 삭제를 검증한다.

- [ ] **F3. 토큰 검증 테스트**
  `email_verified` 거부, `picture` 캡처, `userId` 포함 토큰 왕복·변조 거부를 검증한다.

- [ ] **F4. 가입→계정→탈퇴 통합 테스트**
  첫 로그인 `isNewUser`, 계정 페이지 표시, 두 번째 로그인 갱신, 탈퇴 후 기존 쿠키 무효를 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 기존 쿠키로 로그인 풀림 | Phase 12 쿠키는 `userId`가 없어 미인증이 정상이다. 다시 로그인한다 |
| `email_verified` 거부로 기존 테스트 실패 | mock tokeninfo 응답에 `email_verified: "true"`를 포함했는지 확인 |
| `users` 테이블이 실DB에 없음 | 서버 시작 시 `CREATE TABLE IF NOT EXISTS`가 실행됐는지, `data/` 위치 확인 |
| 탈퇴 후에도 페이지가 열림 | 가드가 `userId`로 `getUserById`를 조회하는지 확인 |
| 헤더 사진이 깨짐 | `picture` URL 이스케이프와 구글 호스팅 URL인지 확인 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되고, `typecheck` 에러 0건이어야 한다.
D1은 실제 Client ID가 필요하므로, 미실행이면 완료 선언에서 분리해 미해결로 보고한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과
(작성 시점: 미실행)
