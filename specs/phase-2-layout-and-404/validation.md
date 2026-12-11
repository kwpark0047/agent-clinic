# Phase 2 검증 — 레이아웃 확장과 404

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.
(작성 시점: 미실행 — 어떤 항목도 미리 통과로 표시하지 않는다.)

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

- [ ] **A3. 의존성 무결성**
  ```sh
  npm ls hono @hono/node-server typescript
  ```
  기대: `missing`/`invalid` 없이 버전 출력.

- [ ] **A4. git 추적 제외 확인**
  ```sh
  git status --porcelain
  ```
  기대: `node_modules/`, `data/`, `*.log`가 보이지 않는다.

## B. 서버 기동

- [ ] **B1. 개발 서버 실행**
  ```sh
  npm run dev
  ```
  기대: 오류 없이 기동, 접속 URL 로그 출력, 프로세스가 유지된다.

- [ ] **B2. 홈 화면 회귀**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
  curl -s http://localhost:3000/ | grep -E "Agent Clinic|/pico.min.css|아직 등록된 환자가 없습니다"
  curl -s http://localhost:3000/ | grep -E "<footer>.*AI 에이전트를 위한 진료 기록장.*</footer>"
  ```
  기대: `200`과 세 명령의 패턴이 모두 출력된다 (푸터 추가 포함).

## C. 404 계약

- [ ] **C1. 없는 페이지 경로**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3000/no-such-page
  ```
  기대: `404 text/html; charset=UTF-8`.

- [ ] **C2. 404 본문 내용**
  ```sh
  curl -s http://localhost:3000/no-such-page | grep -E "<title>404 \| Agent Clinic</title>|페이지를 찾을 수 없습니다|<a href=\"/\">홈으로 돌아가기</a>|AI 에이전트를 위한 진료 기록장"
  ```
  기대: 타이틀·안내 문구·홈 링크·푸터 패턴이 모두 출력된다.

- [ ] **C3. 없는 API 경로도 HTML 404**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3000/api/unknown
  ```
  기대: `404 text/html; charset=UTF-8` (JSON이 아님).

- [ ] **C4. 기존 API 회귀**
  ```sh
  curl -s http://localhost:3000/api/patients
  curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/patients?severity=unknown"
  ```
  기대: `{"success":true,"data":{"patients":[]}}`와 `400`.

## D. 브라우저 수동 확인

- [ ] **D1.** `http://localhost:3000/no-such-page` 접속 시 404 페이지가
  레이아웃(푸터 포함)과 함께 표시된다.
- [ ] **D2.** 홈 화면 아래에 푸터가 표시되고 Pico 스타일이 깨지지 않았다.
- [ ] **D3.** 개발자 도구 Console에 스타일/스크립트 오류가 없다.
- [ ] **D4.** 404 페이지에서 홈 링크를 누르면 `/`로 이동한다.

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 2 항목이 실제 구현과 일치한다.
- [ ] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [ ] **E3.** 변경 파일이 `specs/phase-2-layout-and-404/` 및
  `src/views/layout.ts`, `src/views/not-found.ts`, `src/app.ts`,
  `src/app.test.ts` 범위를 벗어나지 않는다.

## F. Vitest 단위 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. 푸터 테스트**
  `GET /` 본문에 푸터 문구가 포함되는지 검증한다.

- [ ] **F3. 404 테스트**
  없는 경로가 404 + HTML + 타이틀·안내 문구·홈 링크를 반환하는지 검증하고,
  없는 API 경로도 404 HTML인지 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 없는 경로가 404가 아님 | `app.notFound` 등록 여부와 라우트 등록 순서 (serveStatic가 먼저 매칭해도 통과하는지) |
| 404가 JSON으로 응답됨 | 핸들러가 `c.html(...)`을 반환하는지, API 분기가 없는지 |
| 홈 푸터가 없음 | `layout()` 푸터 마크업과 홈 호출부 확인 |
| 타이틀 패턴 불일치 | 규약 확인: 기본 `Agent Clinic`, 페이지별 `{페이지명} \| Agent Clinic` |
| 한글 깨짐 | `Content-Type` charset과 `meta charset="utf-8"` |

## 완료 선언 조건

A~C, E, F의 필수 항목과 D의 사용자 브라우저 확인이 모두 체크되고,
`typecheck` 에러 0건, `/` 200 + `/no-such-page` 404 HTML이 확인되어야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| (작성 시점) | 미실행 | 구현 후 실행해 기록한다 |
