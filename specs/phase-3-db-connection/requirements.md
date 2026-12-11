# Phase 3 요구사항 — DB 연결

## 목표

Phase 1의 빈 배열 상수를 `node:sqlite` 조회로 교체해 환자 목록이 로컬 DB
파일에 저장되고, 서버를 재시작해도 DB 파일·테이블·행이 유지되게 한다.

- 저장소 결정 근거: [sqlite-migration.md](../research/sqlite-migration.md)
  (2026-12-11 `node:sqlite` 채택 확정, `specs/tech-stack.md` 결정 기록 참조)

## 이번 Phase 범위 (In Scope)

1. **DB 모듈 (`src/db.ts`)**
   - `DatabaseSync`로 DB를 열고 `CREATE TABLE IF NOT EXISTS`로 스키마를 보장한다.
   - 기본 경로는 `data/clinic.db` 상수다. `initDatabase(path?)` 인자로 경로를
     바꿀 수 있고, `:memory:`도 허용한다 (테스트용). 환경변수 override는 넣지 않는다.
   - 파일 경로일 때는 부모 디렉터리(`data/`)가 없으면 자동 생성한다.
   - `patients`, `prescriptions` 두 테이블을 모두 생성한다 (아래 데이터 스키마).
   - WAL 모드와 busy timeout은 Node 기본값을 그대로 둔다 (튜닝 없음).
2. **데이터 접근 함수 (`src/db.ts`)**
   - `insertPatient(db, { name, model, symptom, severity, createdAt })`:
     `?` 바인딩 파라미터만 사용하고, 생성된 `id`를 반환한다. HTTP 연결은 하지 않는다.
   - `listPatients(db)`: 전체 행을 `id` 오름차순으로 조회해 `Patient[]` 형태로
     반환한다 (`created_at` → `createdAt` 매핑 포함).
   - `prescriptions`는 이번 Phase에서 스키마만 만들고 쓰기/조회 함수는 넣지 않는다.
3. **서버·라우트 연결**
   - `src/server.ts`: 기동 시 `initDatabase()`로 DB를 열고 앱에 주입한다.
   - `src/routes/patients.ts`: 빈 배열 상수를 제거하고 DB 조회 결과를 사용한다.
     라우트는 `createPatientsRoute(db)` 팩토리로 만들고, `severity` 검증과
     `filterPatientsBySeverity` 순수 함수는 기존 계약 그대로 재사용한다.
   - `src/app.ts`: `createApp(db)` 팩토리로 바꿔 테스트가 `:memory:` DB를
     주입할 수 있게 한다.
4. **테스트**
   - `src/db.test.ts`: `:memory:`에서 insert/list를 검증한다.
   - 임시 파일 DB를 닫고 다시 열어 행이 유지되는지 검증한다 (영속성).
   - `src/app.test.ts`: `:memory:` 앱으로 기존 계약 테스트를 그대로 통과시키고,
     insert한 환자가 목록 API에 나타나는지 검증한다.

## 데이터 스키마

```sql
CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  model TEXT NOT NULL,
  symptom TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

- `created_at`은 ISO 8601 UTC 문자열(TEXT)로 저장한다. API의 `createdAt` 필드와
  1:1로 대응한다.
- `severity` 허용 값은 `SEVERITIES` 상수(Phase 1)와 같은 4종이며 DB CHECK로도 보장한다.
- `prescriptions.patient_id`는 `patients(id)`를 참조한다(FK).

## API 명세 — `GET /api/patients` (계약 변경 없음)

요청·응답 형식은 Phase 1과 동일하다. 달라지는 것은 데이터 소스뿐이다.

| 항목 | 내용 |
| --- | --- |
| 상태 코드 | 200 (유효한 요청) / 400 (허용하지 않는 `severity`) |
| Content-Type | `application/json` |
| 응답 본문 | `{ success, data: { patients } }` — 행이 `id` 오름차순 |
| 데이터 소스 | `listPatients(db)` 조회 결과 (기존 빈 배열 상수 제거) |
| 필터 | `severity`가 있으면 기존 `filterPatientsBySeverity` 적용 (계약 유지) |

## 비기능 요구사항

- 런타임 의존성을 추가하지 않는다 (`node:sqlite` 내장 모듈만 사용).
- SQL에는 사용자 입력을 문자열로 이어 붙이지 않고 반드시 `?` 바인딩을 쓴다.
- TypeScript `strict`에서 타입 에러 0건. DB 행 타입을 `any`로 풀지 않는다.
- `node:sqlite`의 experimental 경고는 허용한다 (tech-stack 기록). 경고를 없애기 위해
  외부 드라이버를 추가하지 않는다.
- 테스트는 `:memory:` 또는 임시 파일 DB를 사용해 실제 `data/clinic.db`를 건드리지 않는다.
- 이번 Phase에는 다중 쓰기 트랜잭션이 없으므로 `BEGIN`/`COMMIT`을 넣지 않는다.

## 제외 범위 (Out of Scope)

- 환자 접수 `POST /patients`와 `insertPatient`의 HTTP 연결 (Phase 5)
- 처방전 쓰기/조회와 UI (Phase 8) — 이번 Phase는 스키마 생성만
- 증상 상수 (Phase 4)
- 환자 목록 화면의 실제 데이터 표시 (Phase 6)
- WAL 모드, busy timeout 등 연결 튜닝
- 마이그레이션 도구/버전 관리 (스키마는 `CREATE TABLE IF NOT EXISTS`로 보장)

## 수용 기준

1. **Given** 서버가 실행 중일 때, **When** `GET /api/patients`를 요청하면,
   **Then** 200과 DB 조회 결과가 반환된다 (행이 없으면 빈 배열).
2. **Given** DB에 환자가 insert된 상태일 때, **When** `GET /api/patients`를
   요청하면, **Then** 해당 환자가 `id` 오름차순 목록에 `createdAt` 필드와 함께 포함된다.
3. **Given** DB에 환자가 있을 때, **When** `GET /api/patients?severity=critical`을
   요청하면, **Then** critical 환자만 반환된다. 허용하지 않는 값은 기존대로 400이다.
4. **Given** 임시 파일 DB에 행을 저장하고 닫은 뒤, **When** 같은 파일로 DB를
   다시 열면, **Then** 행이 그대로 조회된다.
5. **Given** 서버를 재시작했을 때, **When** `data/clinic.db`를 확인하면,
   **Then** 파일과 `patients`, `prescriptions` 테이블이 유지된다.
6. **Given** 저장소를 새로 받았을 때, **When** `npm run typecheck && npm test`를
   실행하면, **Then** 타입 에러 0건이고 전체 테스트가 통과한다.
