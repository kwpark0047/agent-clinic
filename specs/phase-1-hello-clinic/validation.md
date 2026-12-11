# Phase 1 검증 — Hello Clinic

완료 기준(DoD). 아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 Phase 1을 완료로 본다.

## A. 환경·정적 검사

- [x] **A1. Node 버전**
  ```sh
  node -v
  ```
  기대: `v24` 이상. 미만이면 Phase 1 진행 불가.

- [x] **A2. 타입 검사**
  ```sh
  npm run typecheck
  ```
  기대: exit code 0, 에러 0건. (경고가 있어도 에러가 없어야 한다)

- [x] **A3. 의존성 무결성**
  ```sh
  npm ls hono @hono/node-server typescript
  ```
  기대: `missing`/`invalid` 없이 버전 출력.

- [x] **A4. git 추적 제외 확인**
  ```sh
  git status --porcelain
  ```
  기대: `node_modules/`, `data/`, `*.log`가 보이지 않는다.

- [x] **A5. CDN 미사용 확인**
  ```sh
  grep -RIn "cdn\|unpkg\|jsdelivr" src public/pico.min.css || echo "no cdn reference"
  grep -n "pico.min.css" src/views/layout.ts
  ```
  기대: CSS/HTML에서 외부 CDN URL이 없고, 로컬 `/pico.min.css`만 참조한다.

## B. 서버 기동

- [x] **B1. 개발 서버 실행**
  ```sh
  npm run dev
  ```
  기대: 오류 없이 기동, 접속 URL 로그 출력, 프로세스가 유지된다.

- [x] **B2. 정적 자산**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3000/pico.min.css
  ```
  기대: `200 text/css; charset=UTF-8` (또는 `text/css`).

- [x] **B3. 홈 화면 상태 코드**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
  ```
  기대: `200`.

- [x] **B4. 홈 화면 내용**
  ```sh
  curl -s http://localhost:3000/ | grep -E "Agent Clinic|/pico.min.css|아직 등록된 환자가 없습니다"
  ```
  기대: 세 패턴 모두 출력.

- [x] **B5. 홈 화면 메타**
  ```sh
  curl -s http://localhost:3000/ | grep -E '<html lang="ko">|<meta charset="utf-8">|<title>Agent Clinic</title>'
  ```
  기대: 세 패턴 모두 출력.

## C. API

- [x] **C1. 상태 코드와 Content-Type**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3000/api/patients
  ```
  기대: `200 application/json` (charset 파라미터는 있어도 없어도 된다).

- [x] **C2. 응답 본문 정확성**
  ```sh
  curl -s http://localhost:3000/api/patients
  ```
  기대:
  ```json
  {"success":true,"data":{"patients":[]}}
  ```

- [x] **C3. JSON 구조 기계 검증** (jq 사용 가능 시)
  ```sh
  curl -s http://localhost:3000/api/patients \
    | jq -e '.success == true and (.data.patients | type == "array") and (.data.patients | length == 0)'
  ```
  기대: `true` 출력, exit code 0.

- [x] **C4. 재시작 후 동일 응답**
  ```sh
  # 서버 중지 후 재기동
  npm run dev
  curl -s http://localhost:3000/api/patients
  ```
  기대: C2와 동일한 JSON.

- [x] **C5. 유효한 심각도 필터**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" \
    "http://localhost:3000/api/patients?severity=critical"
  curl -s "http://localhost:3000/api/patients?severity=critical"
  ```
  기대: `200 application/json`,
  `{"success":true,"data":{"patients":[]}}`. (Phase 1은 데이터가 없어 빈 배열)

- [x] **C6. 심각도 생략·빈 값**
  ```sh
  curl -s "http://localhost:3000/api/patients?severity="
  ```
  기대: C2와 동일한 전체 목록 응답. 빈 값은 생략으로 간주한다.

- [x] **C7. 허용하지 않는 심각도**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{content_type}\n" \
    "http://localhost:3000/api/patients?severity=unknown"
  curl -s "http://localhost:3000/api/patients?severity=unknown"
  ```
  기대: `400 application/json`, `success:false`,
  `error.code: "INVALID_SEVERITY"`.

- [x] **C8. 대소문자 구분**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" \
    "http://localhost:3000/api/patients?severity=Critical"
  ```
  기대: `400` (허용 값은 소문자만).

## D. 브라우저 수동 확인

- [x] **D1.** `http://localhost:3000/` 접속 시 200과 홈 화면이 표시된다.
- [x] **D2.** Pico CSS가 적용되어 제목·본문·섹션 여백과 타이포그래피가 기본
  브라우저 스타일과 다르다.
- [x] **D3.** 개발자 도구 Console에 스타일/스크립트 오류가 없다.
- [x] **D4.** 창 폭을 좁혀도 가로 스크롤 없이 본문이 읽힌다.

## E. 문서·이력

- [x] **E1.** README만 보고 `npm install` → `npm run dev` → URL 확인이 가능하다.
- [x] **E2.** `specs/roadmap.md`의 Phase 1 항목이 실제 구현과 일치한다.
- [x] **E3.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E4.** 변경 파일이 `specs/phase-1-hello-clinic/requirements.md`,
  `plan.md`, `validation.md` 및 구현 파일 범위를 벗어나지 않는다.

## F. Vitest 단위 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: `vitest run`이 모든 테스트를 통과하고 exit code 0.

- [x] **F2. API 계약 테스트**
  `GET /api/patients`에 대해 다음을 검증하는 테스트가 존재한다.
  - 상태 코드 200
  - `Content-Type`에 `application/json` 포함
  - 본문이 `{"success":true,"data":{"patients":[]}}`와 일치

- [x] **F3. 홈·정적 자산 테스트**
  `GET /`와 `GET /pico.min.css`의 상태 코드, Content-Type, 핵심 문구와
  `/pico.min.css` 로컬 참조를 검증하는 테스트가 존재한다.

- [x] **F4. 심각도 필터 단위 테스트**
  severity가 다른 환자 fixture를 사용해 다음을 검증한다.
  - `critical` 필터는 critical 환자만 반환
  - `low` 필터는 low 환자만 반환
  - 일치하는 환자가 없으면 빈 배열
  - severity 생략/빈 문자열은 전체 fixture 반환
  - 허용하지 않는 값은 400 + `INVALID_SEVERITY`
  - `Critical`처럼 대소문자가 다르면 400

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| `npm run typecheck` 실패 | `tsconfig.json`의 `module`/`moduleResolution`, `.ts` 확장자 임포트 여부 |
| Node가 `.ts`를 실행하지 못함 | Node 버전 24 이상인지, `enum`/`namespace` 사용 여부 |
| `/pico.min.css` 404 | `public/` 경로와 `serveStatic({ root: "./public" })` 설정 |
| API가 HTML 반환 | 라우트 등록 순서(`app.route`)와 `c.json` 사용 여부 |
| `severity` 필터가 400 | 허용 값 상수(`SEVERITIES`)와 대소문자 확인 |
| 한글 깨짐 | `Content-Type` charset과 `meta charset="utf-8"` |

## 완료 선언 조건

A~F의 필수 항목이 모두 체크되고, `typecheck` 에러 0건과
`/`·`/pico.min.css`·`/api/patients`(severity 필터 포함) 세 엔드포인트의 200 응답이
확인되어야 한다. C5~C8과 F4도 포함한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0, Linux. 포트 3000은 다른 프로젝트의 개발 서버가
사용 중이어서 A~C는 `PORT=4321`, 심각도 필터 C5~C8은 `PORT=3400`에서 검증했다.
(애플리케이션 코드 변경 없음)

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| A3 | 통과 | `hono@5.0.1`, `@hono/node-server@2.1.11`, `typescript@7.0.2` |
| A4 | 통과 | `git status --porcelain`에 `node_modules/`, `data/`, `*.log` 없음 |
| A5 | 통과 | CDN/unpkg/jsdelivr 문자열 없음, `/pico.min.css` 로컬 참조 |
| B1 | 통과 | `npm run dev` 기동, `Agent Clinic running at http://localhost:4321` |
| B2 | 통과 | `200 text/css; charset=utf-8` |
| B3 | 통과 | `200` |
| B4 | 통과 | `Agent Clinic`, `/pico.min.css`, `아직 등록된 환자가 없습니다.` 확인 |
| B5 | 통과 | `<html lang="ko">`, `<meta charset="utf-8">`, `<title>Agent Clinic</title>` 확인 |
| C1 | 통과 | `200 application/json` |
| C2 | 통과 | `{"success":true,"data":{"patients":[]}}`와 정확히 일치 |
| C3 | 통과 | jq 미설치로 `node` JSON 파서로 동일 조건 검증 → `true`, exit 0 |
| C4 | 통과 | 서버 재기동 후 C2와 동일한 JSON |
| C5 | 통과 | `200 application/json`, `{"success":true,"data":{"patients":[]}}` |
| C6 | 통과 | `200 application/json`, 빈 값은 전체 목록으로 처리 |
| C7 | 통과 | `400 application/json`, `INVALID_SEVERITY` |
| C8 | 통과 | `400 application/json`, `Critical`도 허용하지 않음 |
| D1~D4 | 통과 | 사용자 브라우저 확인 완료 (Chrome 환경) |
| E1 | 통과 | README의 요구 사항·설치·실행·확인 URL 확인 |
| E2 | 통과 | roadmap Phase 0/1 체크 및 Phase 1 검증 메모 반영 |
| E3 | 통과 | `feat: implement phase 1 hello clinic` Conventional Commit |
| E4 | 통과 | 변경 파일은 Phase 1 구현·문서 범위에 한정 |
| F1 | 통과 | `npm test` → 1 file, 10 tests passed, exit 0 |
| F2 | 통과 | `GET /api/patients` 상태·Content-Type·본문 계약 테스트 |
| F3 | 통과 | 홈 화면과 `/pico.min.css` 로컬 자산 테스트 |
| F4 | 통과 | fixture 필터 3건 + 라우트 심각도 테스트 |

### 추가 요구사항 (심각도 필터)

C5~C8과 F4를 Step 9 구현 후 실행해 모두 통과했다.

A~F의 필수 항목이 모두 통과해 Phase 1 완료 조건을 충족한다.
