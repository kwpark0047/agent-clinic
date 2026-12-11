# Phase 3 검증 — DB 연결

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

이번 Phase는 화면(UI)을 바꾸지 않으므로 브라우저 수동 확인 그룹은 포함하지 않는다.
대신 홈·API 응답의 회귀를 B·C에서 확인한다.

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
  npm ls hono @hono/node-server typescript
  git diff --stat package.json package-lock.json
  ```
  기대: 버전 출력에 `missing`/`invalid`가 없고, 의존성 파일 diff가 없다.

- [x] **A4. git 추적 제외 확인**
  ```sh
  git status --porcelain
  ls data/
  ```
  기대: `data/clinic.db`가 git 상태에 보이지 않고(ignored), 파일 자체는 존재한다.

## B. 서버 기동

- [x] **B1. 개발 서버 실행**
  ```sh
  npm run dev
  ```
  기대: experimental 경고 외에 오류 없이 기동, 접속 URL 로그 출력.

- [x] **B2. 홈 화면 회귀**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
  curl -s http://localhost:3000/ | grep -E "아직 등록된 환자가 없습니다|AI 에이전트를 위한 진료 기록장"
  ```
  기대: `200`과 두 패턴 출력 (Phase 2 레이아웃 유지).

## C. API 계약과 영속성

- [x] **C1. 환자 목록 (빈 DB)**
  ```sh
  curl -s http://localhost:3000/api/patients
  ```
  기대: `{"success":true,"data":{"patients":[]}}` (실DB에 행이 없을 때).

- [x] **C2. 유효한 심각도 필터**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/patients?severity=critical"
  ```
  기대: `200`.

- [x] **C3. 허용하지 않는 심각도**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/patients?severity=unknown"
  ```
  기대: `400` (Phase 1 계약 유지).

- [x] **C4. 실제 DB 파일과 테이블**
  ```sh
  node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('data/clinic.db',{readOnly:true}); console.log(db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name\").all().map(r=>r.name).join(','))"
  ```
  기대: `patients,prescriptions,sqlite_sequence` (순서는 이름순) 포함 출력.

- [x] **C5. 재기동 후 유지**
  ```sh
  # 서버 중지 후 재기동
  npm run dev
  curl -s http://localhost:3000/api/patients
  node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('data/clinic.db',{readOnly:true}); console.log(db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name\").all().map(r=>r.name).join(','))"
  ```
  기대: 재기동 후에도 테이블이 유지되고 C1과 동일한 응답. (행 단위 영속성은 F3의 임시 파일 테스트로 검증)

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 3 항목이 실제 구현과 일치한다.
- [x] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E3.** 변경 파일이 `specs/phase-3-db-connection/`, `src/db.ts`,
  `src/db.test.ts`, `src/routes/patients.ts`, `src/app.ts`, `src/server.ts`,
  `src/app.test.ts` 범위를 벗어나지 않는다.

## F. Vitest 단위·통합 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. DB 단위 테스트 (`:memory:`)**
  `src/db.test.ts`가 insert/list와 `createdAt` 매핑을 검증한다.

- [x] **F3. 영속성 테스트 (임시 파일)**
  임시 파일 DB를 닫고 다시 열어도 행이 유지되는지 검증한다.
  테스트가 실제 `data/clinic.db`를 건드리지 않는지도 함께 확인한다
  (테스트 전후 실DB의 행 수가 같거나, 테스트가 실DB를 열지 않음).

- [x] **F4. API 통합 테스트**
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

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0, Linux. 포트 3000은 다른 프로젝트의 개발 서버가
사용 중이어서 B·C는 `PORT=3100` 개발 서버에서 검증했다. 서버는 `node --watch`로
파일 변경 시 재시작되며, 재시작 후에도 테이블이 유지됨을 확인했다(C5).

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0, 에러 0건 |
| A3 | 통과 | `hono@5.0.1`, `@hono/node-server@2.1.11`, `typescript@7.0.2`, `package.json`/`package-lock.json` diff 없음 |
| A4 | 통과 | git 상태에 `src/` 변경만 표시, `data/clinic.db`(16KB) 존재하나 ignored |
| B1 | 통과 | `PORT=3100 npm run dev` 기동 유지 |
| B2 | 통과 | `HOME 200`, 빈 상태 문구·푸터 패턴 출력 |
| C1 | 통과 | `{"success":true,"data":{"patients":[]}}` |
| C2 | 통과 | `SEVOK 200` |
| C3 | 통과 | `SEV400 400` |
| C4 | 통과 | `TABLES patients,prescriptions,sqlite_sequence` |
| C5 | 통과 | watch 재시작 후에도 테이블 유지, C1과 동일 응답. 행 영속성은 F3 |
| E1 | 통과 | roadmap Phase 3 체크 및 완료 상태 반영 (본 커밋) |
| E2 | 통과 | `feat:`, `docs:` Conventional Commits |
| E3 | 통과 | 변경 파일은 Phase 3 스펙·구현 범위에 한정 |
| F1 | 통과 | `npm test` → 2 files, 17 tests passed, exit 0 |
| F2 | 통과 | `:memory:` insert/list + `createdAt` 매핑 테스트 |
| F3 | 통과 | 임시 파일 닫고 재개방해 행 유지 확인, 실DB 미접촉 |
| F4 | 통과 | insert 후 API 목록·심각도 필터 통합 테스트 |

C4·C5의 조회 명령은 처음에 SQL 따옴표 이스케이프 오류(`"table"`을 식별자로
해석)로 실패해, 명령을 올바른 인용으로 고쳐 재실행해 통과했다. (앱 코드 문제 아님)
