# Phase 3 검증 — DB 연결

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.
(작성 시점: 미실행 — 어떤 항목도 미리 통과로 표시하지 않는다.)

이번 Phase는 화면(UI)을 바꾸지 않으므로 브라우저 수동 확인 그룹은 포함하지 않는다.
대신 홈·API 응답의 회귀를 B·C에서 확인한다.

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
  npm ls hono @hono/node-server typescript
  git diff --stat package.json package-lock.json
  ```
  기대: 버전 출력에 `missing`/`invalid`가 없고, 의존성 파일 diff가 없다.

- [ ] **A4. git 추적 제외 확인**
  ```sh
  git status --porcelain
  ls data/
  ```
  기대: `data/clinic.db`가 git 상태에 보이지 않고(ignored), 파일 자체는 존재한다.

## B. 서버 기동

- [ ] **B1. 개발 서버 실행**
  ```sh
  npm run dev
  ```
  기대: experimental 경고 외에 오류 없이 기동, 접속 URL 로그 출력.

- [ ] **B2. 홈 화면 회귀**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
  curl -s http://localhost:3000/ | grep -E "아직 등록된 환자가 없습니다|AI 에이전트를 위한 진료 기록장"
  ```
  기대: `200`과 두 패턴 출력 (Phase 2 레이아웃 유지).

## C. API 계약과 영속성

- [ ] **C1. 환자 목록 (빈 DB)**
  ```sh
  curl -s http://localhost:3000/api/patients
  ```
  기대: `{"success":true,"data":{"patients":[]}}` (실DB에 행이 없을 때).

- [ ] **C2. 유효한 심각도 필터**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/patients?severity=critical"
  ```
  기대: `200`.

- [ ] **C3. 허용하지 않는 심각도**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/patients?severity=unknown"
  ```
  기대: `400` (Phase 1 계약 유지).

- [ ] **C4. 실제 DB 파일과 테이블**
  ```sh
  node -e 'const {DatabaseSync}=require("node:sqlite"); const db=new DatabaseSync("data/clinic.db",{readOnly:true}); console.log(db.prepare("SELECT name FROM sqlite_master WHERE type=\"table\" ORDER BY name").all().map(r=>r.name).join(","))'
  ```
  기대: `patients,prescriptions,sqlite_sequence` (순서는 이름순) 포함 출력.

- [ ] **C5. 재기동 후 유지**
  ```sh
  # 서버 중지 후 재기동
  npm run dev
  curl -s http://localhost:3000/api/patients
  node -e 'const {DatabaseSync}=require("node:sqlite"); const db=new DatabaseSync("data/clinic.db",{readOnly:true}); console.log(db.prepare("SELECT name FROM sqlite_master WHERE type=\"table\" ORDER BY name").all().map(r=>r.name).join(","))'
  ```
  기대: 재기동 후에도 테이블이 유지되고 C1과 동일한 응답. (행 단위 영속성은 F3의 임시 파일 테스트로 검증)

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 3 항목이 실제 구현과 일치한다.
- [ ] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [ ] **E3.** 변경 파일이 `specs/phase-3-db-connection/`, `src/db.ts`,
  `src/db.test.ts`, `src/routes/patients.ts`, `src/app.ts`, `src/server.ts`,
  `src/app.test.ts` 범위를 벗어나지 않는다.

## F. Vitest 단위·통합 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. DB 단위 테스트 (`:memory:`)**
  `src/db.test.ts`가 insert/list와 `createdAt` 매핑을 검증한다.

- [ ] **F3. 영속성 테스트 (임시 파일)**
  임시 파일 DB를 닫고 다시 열어도 행이 유지되는지 검증한다.
  테스트가 실제 `data/clinic.db`를 건드리지 않는지도 함께 확인한다
  (테스트 전후 실DB의 행 수가 같거나, 테스트가 실DB를 열지 않음).

- [ ] **F4. API 통합 테스트**
  insert한 환자가 `GET /api/patients`에 나타나고 `severity` 필터가
  실제 행에 적용되는지 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| `ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite` | Node 버전 24 이상인지 (`node -v`) |
| 서버 기동 시 experimental 경고 | 허용된 경고다. 오류가 아니라면 진행 (tech-stack 기록) |
| `data/` 디렉터리가 없음 | `initDatabase`의 자동 생성 여부, 실행 위치가 저장소 루트인지 |
| 목록이 항상 빈 배열 | 라우트가 `listPatients(db)`를 쓰는지, 빈 상수가 남았는지 |
| 테스트가 실DB를 건드림 | 앱 팩토리에 `:memory:`를 주입하는지, 기본 경로 상수를 쓰지 않는지 |
| 타입 에러 (`any` 관련) | DB 행 타입을 명시 타입/`unknown` 좁히기로 받았는지 |

## 완료 선언 조건

A~C, E, F의 필수 항목이 모두 체크되고, `typecheck` 에러 0건,
`data/clinic.db`와 두 테이블이 재기동 후에도 유지되는 것이 확인되어야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| (작성 시점) | 미실행 | 구현 후 실행해 기록한다 |
