# Phase 3 구현 계획 — DB 연결

각 Step은 독립적으로 검증 가능하게 쓰고, 앞 Step이 끝나야 다음 Step으로 간다.
`src/app.ts`의 앱 생성 방식이 바뀌므로 Step 3에서 테스트 import 갱신까지 포함한다.

## Step 1. DB 초기화와 스키마 (`src/db.ts`)

- [ ] `src/db.ts`를 만든다.
  - 기본 경로 상수 `data/clinic.db`, `initDatabase(path?)`를 export한다.
  - 파일 경로면 부모 디렉터리를 `mkdirSync(..., { recursive: true })`로 자동 생성한다.
    `:memory:`일 때는 생성하지 않는다.
  - `patients`, `prescriptions` 테이블을 `CREATE TABLE IF NOT EXISTS`로 만든다
    (스키마는 requirements 참조, `severity` CHECK 4종 포함).
  - WAL·busy timeout 등 옵션은 설정하지 않는다 (기본값).

**검증**

```sh
npm run typecheck
node -e 'const {DatabaseSync}=require("node:sqlite"); const db=new DatabaseSync(":memory:"); db.exec("CREATE TABLE IF NOT EXISTS t (id INTEGER)"); console.log("sqlite ok")'
```

**완료 조건:** 타입 에러 0건, `sqlite ok` 출력. (테이블 생성 자체는 Step 4 테스트로 검증)

## Step 2. 환자 데이터 접근 함수 (`src/db.ts`)

- [ ] `insertPatient(db, input)`를 추가한다.
  - 입력: `{ name, model, symptom, severity, createdAt }`
  - `prepare("INSERT INTO patients (...) VALUES (?, ?, ?, ?, ?)")` 바인딩만 사용한다.
  - 반환값: `lastInsertRowid`를 `number`로 변환해 반환한다.
- [ ] `listPatients(db)`를 추가한다.
  - `SELECT id, name, model, symptom, severity, created_at FROM patients ORDER BY id ASC`
  - 행을 `{ id, name, model, symptom, severity, createdAt }`(`Patient` 형태)으로 매핑한다.
  - DB 행 타입은 `any`를 쓰지 않고 `unknown`에서 좁히거나 명시 타입으로 받는다.

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건. (함수 동작은 Step 4 테스트로 검증)

## Step 3. 서버·라우트·앱 연결

- [ ] `src/routes/patients.ts`:
  - 빈 배열 상수 `patients`와 그 주석을 제거한다.
  - `patientsRoute` 상수를 `createPatientsRoute(db)` 팩토리로 바꾼다.
    핸들러는 `listPatients(db)` 결과를 기존 `filterPatientsBySeverity`로 거른다.
  - `SEVERITIES`, `PatientSeverity`, `Patient`, `filterPatientsBySeverity`는 그대로 export한다.
- [ ] `src/app.ts`: 무인자 `app` export를 `createApp(db)` 팩토리로 바꾼다.
  (`serveStatic`, `GET /`, `app.route("/api/patients", createPatientsRoute(db))`,
  404 핸들러 구성은 기존과 동일)
- [ ] `src/server.ts`: `initDatabase()`를 호출해 DB를 만들고 `createApp(db)`로 서빙한다.
- [ ] `src/app.test.ts`: import를 `createApp` + `initDatabase(":memory:")`로 갱신한다.
  (기존 테스트 기대값은 변경하지 않는다 — 빈 목록 계약은 그대로 통과해야 한다)

**검증**

```sh
npm run typecheck
npm test
```

**완료 조건:** 타입 에러 0건, 기존 전체 테스트 통과 (exit 0).
이 시점에 앱이 실제 DB 없이도 `:memory:`로 동작한다.

## Step 4. DB 단위·통합 테스트 (`src/db.test.ts`)

- [ ] `src/db.test.ts`를 만든다.
  - `:memory:` DB에서 `insertPatient` 후 `listPatients`가 행을 반환하고
    `createdAt` 매핑이 맞는지 검증한다.
  - `sqlite_master`에 `patients`, `prescriptions` 테이블이 있는지 검증한다.
  - 임시 파일(`os.tmpdir()` + `mkdtemp`)에 저장하고 DB를 닫은 뒤 다시 열어
    행이 유지되는지 검증한다 (재시작 영속성). 테스트 후 임시 디렉터리를 정리한다.
- [ ] `src/app.test.ts`에 통합 테스트를 추가한다.
  - `:memory:` 앱의 DB에 환자를 insert한 뒤 `GET /api/patients`에 포함되는지,
    `?severity=` 필터가 실제 행에 적용되는지 검증한다.

**검증**

```sh
npm test
npm run typecheck
```

**완료 조건:** 전체 테스트 통과. 실제 `data/clinic.db`는 테스트로 건드리지 않는다.

## Step 5. 검증 실행과 완료 기록

- [ ] `validation.md`의 A·B·C·E·F를 실제로 실행하고 결과를 기록한다.
  (UI 변경이 없으므로 브라우저 확인 그룹 D는 포함하지 않는다)
- [ ] 서버 기동으로 `data/clinic.db`와 테이블이 생기는지, 재기동 후에도
  유지되는지 확인한다.
- [ ] 통과하면 `specs/roadmap.md` Phase 3를 완료로 표시한다.

**검증**

```sh
npm run typecheck && npm test
curl -s http://localhost:3000/api/patients
ls -l data/clinic.db
```

**완료 조건:** validation 필수 항목 통과. 확인하지 못한 항목은 미해결로 남긴다.

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4 → Step 5 (전부 순차)

- Step 2는 Step 1의 `initDatabase`가 만든 DB를 받으므로 Step 1 이후여야 한다.
- Step 3은 Step 2의 `listPatients`를 쓰므로 Step 2 이후여야 하고,
  `app.ts`·`server.ts`·`patients.ts`를 함께 바꾸는 원자적 변경이다.
- Step 4의 테스트는 Step 3의 팩토리(`createApp`)를 사용하므로 Step 3 이후여야 한다.

## 진행 상태

- [x] Step 1. DB 초기화와 스키마
- [x] Step 2. 환자 데이터 접근 함수
- [x] Step 3. 서버·라우트·앱 연결
- [x] Step 4. DB 단위·통합 테스트
- [ ] Step 5. 검증 실행과 완료 기록 (기계 검증 통과, roadmap 완료 표시 대기)
