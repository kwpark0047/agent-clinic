# Phase 13 검증 — 구글 회원가입·계정 고도화

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

실제 구글 로그인(D1)은 실제 `GOOGLE_CLIENT_ID`가 필요하므로 분리해 보고한다.
필수 항목은 A~C, E, F이며, D1만 보류된다.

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
  git diff --stat HEAD -- package.json package-lock.json
  ```
  기대: 의존성 파일 diff가 없다.

## B. 서버 기동

- [x] **B1. 활성화 모드 one-shot 서버 (3199)**
  ```sh
  SESSION_SECRET=test-secret GOOGLE_CLIENT_ID=test-client-id PORT=3199 node src/server.ts
  ```
  기대: 기동 오류 없이 접속 URL 로그 출력.

- [x] **B2. 비활성 모드 개발 서버 (3100)**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  ```
  기대: `200` (로컬 개방 모드 유지).

## C. 화면·API 계약

- [x] **C1. 미인증 `/account` 차단 (활성화 모드)**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:3199/account
  ```
  기대: `302`와 `/login`으로의 리다이렉트.

- [x] **C2. 잘못된 자격 증명 거부 (활성화 모드)**
  ```sh
  curl -s -X POST -H "content-type: application/json" -d '{"credential":"invalid-token"}' http://localhost:3199/auth/google
  ```
  기대: 401 `INVALID_GOOGLE_TOKEN` (사용자 행이 생기지 않음은 F에서 검증).

- [x] **C3. 비활성 모드 `/account` 안내**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/account
  ```
  기대: `503` (로그인 설정 안내 페이지).

- [x] **C4. 회원가입 화면 `/signup` (2026-12-11 추가)**
  ```sh
  curl -s http://localhost:3199/signup | grep -E "회원가입|gsi/client"
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/signup
  ```
  기대: 활성화 시 200과 회원가입 안내·구글 버튼, 비활성 시 `503` 안내. 네비게이션에 회원가입 링크가 보인다.

## D. 브라우저 수동 확인

- [ ] **D1. 실제 구글 로그인으로 가입·재로그인·탈퇴 확인 (보류 가능)**
  실제 `GOOGLE_CLIENT_ID`를 발급받아 로그인 활성화 모드로 실행하고
  가입(`/account` 안내), 헤더 이름·사진 표시, 회원탈퇴 후 세션 무효화를 확인한다.
  Client ID가 없으면 미해결로 분리 보고한다.

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 13 항목이 실제 구현과 일치한다.
- [x] **E2.** SSOT 개정(계정 DB 허용 기록)이 구현보다 먼저 커밋됐다.
- [x] **E3.** 변경 파일이 Phase 13 스펙·인증 범위(`src/auth.ts`, `src/db.ts`,
      `src/app.ts`, `src/routes/pages.ts`, `src/views/`, `public/style.css`, 테스트)를 벗어나지 않는다.

## F. Vitest 단위·통합 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. users DB 테스트**
  가입 upsert, 재로그인 갱신(가입일 유지·마지막 로그인 갱신), 조회, 삭제를 검증한다.

- [x] **F3. 토큰 검증 테스트**
  `email_verified` 거부, `picture` 캡처, `userId` 포함 토큰 왕복·변조 거부를 검증한다.

- [x] **F4. 가입→계정→탈퇴 통합 테스트**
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

## 실행 결과 (2026-12-11)

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| A3 | 통과 | `git diff package.json package-lock.json` → diff 없음 (의존성 추가 없음) |
| B1 | 통과 | 활성화 모드 one-shot 서버(3199) 기동, 미인증 302/401·GIS 버튼·잘못된 credential 401 확인 |
| B2 | 통과 | 비활성 모드 개발 서버(3100) HOME 200, `/login`·`/account` 503 |
| C1 | 통과 | 활성화 모드 미인증 `/account` → 302 `/login`, API → 401 |
| C2 | 통과 | 잘못된 credential → 401 `INVALID_GOOGLE_TOKEN` |
| C3 | 통과 | 비활성 모드 `/account` → 503 + `GOOGLE_CLIENT_ID` 설정 안내 |
| C4 | 통과 | 활성화 `/signup` → 200 (GIS 스크립트·Client ID·자동 가입 안내), 비활성 `/signup` → 503, 홈 nav에 회원가입 링크 (Vitest + curl) |
| D1 | 미해결 (분리 보고) | 실제 `GOOGLE_CLIENT_ID`가 필요하다. 자동 검증 범위 밖으로 남긴다 |
| E1 | 통과 | roadmap Phase 13 체크 및 완료 상태 반영 (본 커밋) |
| E2 | 통과 | SSOT 개정 `603e63e`가 구현보다 먼저 커밋됨 |
| E3 | 통과 | 변경 파일은 Phase 13 스펙·인증 범위에 한정 |
| F1 | 통과 | `npm test` → 7 files, 96 tests passed |
| F2 | 통과 | `src/db.test.ts` users upsert/갱신/조회/삭제 |
| F3 | 통과 | `src/auth.test.ts` 세션·`email_verified` 거부·`picture`·`userId` 검증 |
| F4 | 통과 | 가입(`isNewUser`)→계정 페이지→재로그인 갱신→탈퇴 후 기존 쿠키 무효 통합 |

활성화 모드는 실제 DB를 건드리지 않기 위해 임시 복사본 서버(3199)에서 검증했다.
비활성화 모드는 3100 개발 서버에서 검증했다.
