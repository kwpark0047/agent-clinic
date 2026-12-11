# Phase 1 구현 계획 — Hello Clinic

각 Step은 독립적으로 검증 가능하며, 앞 Step이 끝난 뒤 다음으로 넘어간다.
`<repo>`는 `/home/user/dev/agent-clinic`을 의미한다.

## Step 1. 프로젝트 기반 파일 생성

- [ ] `package.json` 생성
  - `"type": "module"`, `"engines": { "node": ">=24" }`
  - `dev`: `node --watch src/server.ts`
  - `start`: `node src/server.ts`
  - `typecheck`: `tsc --noEmit`
- [ ] `tsconfig.json` 생성
  - `target: ES2023`, `module: NodeNext`, `moduleResolution: NodeNext`
  - `strict: true`, `noEmit: true`, `allowImportingTsExtensions: true`
  - `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true` (Node 타입 스트리핑 호환)
  - `types: ["node"]`
- [ ] `.gitignore`에 `node_modules/`, `data/`, `.env*`, `*.log` 추가

**검증**

```sh
node -v                      # v24 이상
npm pkg get type engines     # "module", { node: ">=24" }
```

**완료 조건:** `npm run typecheck`가 파일이 없어도 설정 오류 없이 실행된다.

## Step 2. 의존성 설치

- [ ] 런타임: `npm install hono @hono/node-server`
- [ ] 개발: `npm install -D typescript @types/node`

**검증:** `npm ls hono @hono/node-server typescript`에서 오류 없이 버전이 출력된다.

**완료 조건:** `package.json`의 `dependencies`/`devDependencies`에만 추가되고,
`node_modules/`가 git 추적 대상이 아니다.

## Step 3. Pico CSS 로컬 자산 추가

- [ ] `public/` 디렉터리 생성
- [ ] Pico CSS 2.x 안정 버전의 `pico.min.css`를 내려받아 `public/pico.min.css`로 저장
- [ ] 파일을 저장소에 커밋 (CDN·자동 다운로드 스크립트 사용 금지)

**검증**

```sh
test -s public/pico.min.css && echo ok
grep -c "pico" public/pico.min.css | head -1
```

**완료 조건:** 파일이 비어 있지 않고, HTML이 CDN이 아닌 `/pico.min.css`를 참조한다.

## Step 4. 서버 골격

- [ ] `src/server.ts` 생성
  - `Hono` 인스턴스 생성
  - `serveStatic({ root: "./public" })`로 정적 파일 서빙
  - `serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) })`
  - 시작 로그에 접속 URL 출력

**검증:** `npm run dev` 실행 시 서버가 기동되고 종료되지 않는다.

**완료 조건:** `curl -I http://localhost:3000/pico.min.css`가 200을 반환한다.

## Step 5. 공통 레이아웃과 홈 화면

- [ ] `src/views/layout.ts`에 `layout({ title, body })` 문자열 템플릿 함수 작성
  - `<!doctype html>`, `lang="ko"`, `meta charset`, viewport
  - `<link rel="stylesheet" href="/pico.min.css">`
  - `<main class="container">` 안에 본문 삽입
- [ ] `src/views/home.ts`에 `homePage()` 작성
  - h1 `Agent Clinic`, 서비스 소개 문단
  - `환자 목록` 섹션과 빈 상태 문구 `아직 등록된 환자가 없습니다.`
- [ ] `src/server.ts`에 `GET /` 라우트 추가 (200 HTML)

**검증**

```sh
curl -s http://localhost:3000/ | grep -E "Agent Clinic|pico.min.css|아직 등록된 환자가 없습니다"
```

**완료 조건:** 세 문구가 모두 응답 HTML에 포함된다.

## Step 6. 환자 목록 API

- [ ] `src/routes/patients.ts`에 `patientsRoute` 작성
  - `GET /` → `c.json({ success: true, data: { patients: [] } })`
  - 빈 배열은 `const patients: Patient[] = []`처럼 타입이 드러나게 선언
- [ ] `Patient` 타입은 이번 Phase에서 최소 형태로 정의하거나, 빈 배열 추론에 맡긴다.
  (DB 필드는 Phase 3에서 확정)
- [ ] `src/server.ts`에서 `app.route("/api/patients", patientsRoute)`

**검증**

```sh
curl -s http://localhost:3000/api/patients
# {"success":true,"data":{"patients":[]}}
```

**완료 조건:** 상태 코드 200, Content-Type `application/json`, 본문이 위 JSON과
정확히 일치한다.

## Step 7. README와 로드맵 갱신

- [ ] README에 요구 사항(Node 24+), 설치, 실행, 확인 URL 추가
- [ ] `specs/roadmap.md` Phase 1 완료 항목 체크, Phase 2 범위 조정
- [ ] `specs/phase-1-hello-clinic/` 문서 3종 커밋

**검증:** `git status`에 의도한 파일만 보인다.

**완료 조건:** 새로 받은 사람이 README만 보고 서버를 띄울 수 있다.

## Step 8. 최종 수동 검증

- [ ] `npm run typecheck` → 에러 0건
- [ ] `npm run dev`로 서버 기동
- [ ] `validation.md`의 curl 체크리스트 전체 수행
- [ ] 브라우저에서 `/`를 열어 Pico 스타일이 적용되는지 확인
- [ ] 서버 재시작 후 API 응답이 동일한지 확인

**완료 조건:** `validation.md`의 모든 필수 항목이 통과한다.

## Step 9. 심각도 필터 API 확장 (추가 요구사항)

- [ ] `src/routes/patients.ts`에 `SEVERITIES` 상수와 `PatientSeverity` 타입 추가
  - `const SEVERITIES = ["critical", "high", "medium", "low"] as const`
  - `type PatientSeverity = (typeof SEVERITIES)[number]`
  - `Patient` 타입에 `severity: PatientSeverity` 필드 추가
- [ ] `patientsRoute.get("/")` 핸들러에서 `c.req.query("severity")` 처리
  - 생략 또는 빈 문자열 → 전체 목록
  - 허용 값 → `patient.severity === severity`인 환자만 반환
  - 허용하지 않는 값 → 400
    `{ success:false, error:{ code:"INVALID_SEVERITY", message:"..." } }`
- [ ] 필터 로직을 순수 함수 `filterPatientsBySeverity(patients, severity)`로 분리
  - Phase 1의 빈 배열뿐 아니라 fixture로도 검증할 수 있게 한다.
- [ ] Vitest 테스트 추가 (`src/routes/patients.test.ts` 또는 `src/app.test.ts`)
  - severity 생략/빈 값 → 전체 fixture
  - `critical`/`low` → 일치하는 환자만
  - 일치 없음 → 빈 배열
  - 허용하지 않는 값 → 400 + `INVALID_SEVERITY`
  - `?severity=Critical` → 400

**검증**

```sh
curl -s "http://localhost:3000/api/patients?severity=critical"
# {"success":true,"data":{"patients":[]}}

curl -s -o /dev/null -w "%{http_code}\n" \
  "http://localhost:3000/api/patients?severity=unknown"
# 400

npm test
npm run typecheck
```

**완료 조건:** `validation.md`의 C5~C8과 F4가 통과하고, 유효/빈 값/허용하지 않는
값의 세 경로가 모두 명세대로 동작한다.

## 작업 순서 요약

```
Step 1 → Step 2 → Step 3 → Step 4 → Step 5 → Step 6 → Step 7 → Step 8 → Step 9
```

Step 2(의존성)와 Step 3(Pico 자산)은 서로 독립적이지만, Step 4가 둘 다 필요하므로
순서를 유지한다. Step 5와 Step 6은 모두 Step 4 이후에 가능하며, 파일이 겹치는
`src/server.ts` 편집은 순차적으로 수행한다.

## 진행 상태

- [x] Step 1. 프로젝트 기반 파일 생성
- [x] Step 2. 의존성 설치 (`hono`, `@hono/node-server`, `typescript`, `@types/node`)
- [x] Step 3. Pico CSS 2.1.1 로컬 자산 추가 (`public/pico.min.css`, 83KB)
- [x] Step 4. 서버 골격
- [x] Step 5. 공통 레이아웃과 홈 화면
- [x] Step 6. 환자 목록 API
- [x] Step 7. README와 로드맵 갱신
- [x] Step 8. 최종 수동 검증 — A~F 전체 통과, 커밋 완료.
- [ ] Step 9. 심각도 필터 API 확장 — 명세 확정, 구현 대기

검증 결과는 [validation.md](validation.md)의 `실행 결과` 표와 대조했다.
브라우저 확인(D1~D4)과 Vitest 단위 테스트(F1~F3)까지 완료했다. 추가 요구사항인
Step 9(C5~C8, F4)가 남아 있으므로 Phase 1 완료 선언은 Step 9 완료 후로 보류한다.
