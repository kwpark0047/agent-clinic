# Frontend Design Enhancement 검증

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

화면 확인은 curl HTML 패턴으로 수행한다 (브라우저 GUI 없이 HTML 구조를 기계적으로 대조).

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

## B. 서버 기동

- [x] **B1. 개발 서버**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3000/style.css
  curl -s http://localhost:3000/style.css | grep -E "0f766e|logo-mark|prescription-item"
  ```
  기대: `200`, `200 text/css`, 틸 그린 토큰과 신규 클래스 출력.

## C. 화면 계약

- [x] **C1. 공통 레이아웃**
  ```sh
  curl -s http://localhost:3000/ | grep -E "logo-mark|site-footer|style.css"
  ```
  기대: 브랜드 십자 마크, 푸터, 스타일 링크 출력.

- [x] **C2. 홈 빈 상태**
  ```sh
  curl -s http://localhost:3000/ | grep -E "아직 등록된 환자가 없습니다|환자 접수하기|상세 확인|처방 기록"
  ```
  기대: 기존 빈 상태 문구, CTA, 흐름 순서 목록 항목 출력 (실DB가 비어 있을 때).

- [x] **C3. 접수 폼 그룹**
  ```sh
  curl -s http://localhost:3000/patients/new | grep -E "환자 정보|증상·심각도|aria-describedby"
  ```
  기대: fieldset 그룹 제목과 도움말 연결 출력.

- [x] **C4. 404 페이지**
  ```sh
  curl -s http://localhost:3000/no-such-page | grep -E "error-code|페이지를 찾을 수 없습니다"
  ```
  기대: `error-code` 클래스와 기존 문구 출력.

## E. 문서·이력

- [x] **E1.** 라우트·DB·API 계약 파일(`src/routes/`, `src/db.ts`)이 변경되지 않았다.
- [x] **E2.** 변경 범위가 `specs/frontend-design-enhancement/`, `public/style.css`,
      `src/views/`, 관련 테스트 파일에 한정된다.
- [x] **E3.** 커밋 메시지가 Conventional Commits 형식을 따른다.

## F. Vitest 단위·통합 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. 디자인 요소 테스트**
  `/style.css` 서빙과 토큰, 홈 순서 목록, 폼 그룹, 상세 타임라인 클래스를
  검증하는 테스트가 통과한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| primary 색이 바뀌지 않음 | Pico 변수명(`--pico-primary-background`)과 링크 순서(pico 다음 style.css) 확인 |
| `/style.css` 404 | `public/style.css` 위치와 정적 서빙 경로 확인 |
| 테스트 문구 불일치 | 기존 계약 문구를 의도치 않게 바꿨는지 diff 확인 |
| 심각도 뱃지 색 깨짐 | `.severity-*` 규칙이 토큰 override 뒤에도 남아 있는지 확인 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되어야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

포트 3000은 다른 프로젝트가 사용 중이어서 검증은 `PORT=3100` 개발 서버에서 수행했다.

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → v26.15.0 |
| A2 | 통과 | `npm run typecheck` → exit 0 |
| B1 | 통과 | `/style.css` 200(text/css), 토큰 `0f766e`·`logo-mark`·`prescription-item` 출력 |
| C1 | 통과 | 홈에 `logo-mark`, `site-footer`, style.css 링크 출력 |
| C2 | 통과 | 빈 상태 문구, 접수 CTA(`role="button"`), 순서 목록 "상세 페이지에서 증상 확인하기" 출력 |
| C3 | 통과 | `<legend>환자 정보</legend>`, `<legend>증상·심각도</legend>` 출력 |
| C4 | 통과 | 404 페이지에 `error-code`와 기존 문구 출력 |
| E1 | 통과 | 라우트·DB 파일 변경 없음 (`src/views/`, `public/style.css`, 테스트만 변경) |
| E2 | 통과 | 변경 파일이 스펙·뷰·스타일·테스트 범위에 한정 |
| E3 | 통과 | `docs:`/`feat:` Conventional Commits |
| F1 | 통과 | `npm test` → 5 files, 57 tests passed |
| F2 | 통과 | style.css 토큰, 순서 목록, 테이블 래퍼, fieldset, 타임라인 테스트 추가·통과 |
