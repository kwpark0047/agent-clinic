# Research — 인메모리 저장소 → SQLite 마이그레이션 검토

- 상태: **검토 기록 (결정 대기)** — 이 문서는 기술 검토만 기록한다. 코드 변경 없음.
- 작성일: 2026-12-11
- 기준 브랜치: `replan/add-vitest`
- 관련 SSOT: [roadmap.md](../roadmap.md) Phase 3 · [tech-stack.md](../tech-stack.md) · [glossary.md](../glossary.md)

> 다음 단계(SSOT 수정, Phase 3 명세, 구현)는 사용자가 이 검토를 승인한 뒤에
> 진행한다. 이 단계에서는 `tech-stack.md`와 `roadmap.md`를 수정하지 않는다.

## 1. 검토 질문

Phase 1의 인메모리 저장소를 Phase 3에서 어떤 SQLite로 교체할 것인가?

- 후보 A: `node:sqlite` (`DatabaseSync`) — Node 내장 모듈
- 후보 B: `better-sqlite3` — 외부 npm 네이티브 패키지

## 2. 현재 상태 (코드 기준 증거)

| 항목 | 현재 상태 |
|---|---|
| 저장 위치 | `src/routes/patients.ts:31-33` — `const patients: Patient[] = []` 빈 배열 상수 하나. 주석에 “Phase 3에서 이 배열을 node:sqlite 조회 결과로 교체한다”고 예고돼 있다 |
| 쓰기 경로 | 없음. 접수(`POST /patients`)는 Phase 5 예정이라 현재는 읽기 계약만 존재 |
| 읽기 경로 | `GET /api/patients` + 순수 함수 `filterPatientsBySeverity()` |
| 영속성 | 없음. 재시작하면 빈 목록. Phase 1 계약상 정상 동작 |
| 의존성 | 런타임 `hono`, `@hono/node-server` 2개뿐 (`package.json`). SQLite 라이브러리 없음 |
| 타입 지원 | `@types/node`에 `sqlite.d.ts` 포함 (`DatabaseSync`, `StatementSync` 선언). 별도 `@types` 불필요 |
| DB 파일 위치 | [roadmap.md](../roadmap.md) Phase 3: `data/clinic.db`, `.gitignore`의 `data/` 포함됨 |
| 예정 스키마 | `patients`, `prescriptions` 테이블 (없으면 생성). 필드는 [glossary.md](../glossary.md) 기준 `id, name, model, symptom, created_at`(+ Phase 1 계약의 `severity`) |

로드맵 순서 근거상 DB(Phase 3)는 접수(Phase 5)보다 앞에 있어야 하며, 증상
상수(Phase 4)보다 먼저 스키마와 저장 경로를 고정하는 단계다.

## 3. 후보 비교

| 기준 | A. `node:sqlite` | B. `better-sqlite3` |
|---|---|---|
| 설치·의존성 | **없음.** Node 24 내장 모듈. `npm install` 산출물·락파일 변화 없음 | 신규 런타임 의존성 추가. 네이티브 바이너리(`better_sqlite3.node`) 로딩 |
| 빌드 요구 | 없음 (빌드 단계 없음 원칙 유지) | 메이저 플랫폼 프리빌트 제공. 없으면 컴파일 필요 — 설치 환경(파이썬/툴체인)에 따라 실패 가능 |
| Node 버전 결합 | 런타임 자체가 모듈을 제공. `engines.node >= 24`와 정합 | Node ABI(`NODE_MODULE_VERSION`)에 결합. 메이저 Node 업그레이드 시 프리빌트/재빌드 확인 필요 |
| 안정성 상태 | Node 24에서 experimental. [tech-stack.md](../tech-stack.md)에 “실행 시 경고가 출력될 수 있으나 외부 드라이버를 추가하지 않는다”고 이미 기록됨. 사용 표면이 작으면 영향 격리 가능 | 성숙한 라이브러리. 동기 API와 트랜잭션 헬퍼가 풍부 |
| 주요 API | `new DatabaseSync(path)`, `prepare().run/get/all/iterate()`, `exec()`. `:memory:` 지원. FK 제약 기본 ON, busy timeout 기본값 0 | `new Database(path)`, `prepare().run/get/all/iterate()`, `pragma()`, `.transaction()` 헬퍼, `serialize()`/백업. busy timeout 기본값 5000ms |
| 트랜잭션 | 헬퍼 없음 → `BEGIN/COMMIT/ROLLBACK`을 `exec`로 직접 관리 (내부에서 `isTransaction`으로 상태 판별 가능) | `.transaction(fn)` 래퍼가 중첩·롤백을 대신 처리 |
| TypeScript/ESM | 내장 모듈이라 `erasableSyntaxOnly` 타입 스트리핑과 충돌 없음. 타입은 `@types/node` 제공 | CJS 네이티브 모듈이라 ESM import 상호운용 확인 필요. 자체 타입 제공 |
| 테스트 격리 | `:memory:`로 즉시 생성 가능. 영속성 검증은 임시 파일 | 동일하게 `:memory:`/임시 파일 가능 |
| 성능 | 소규모 로컬 데이터에서 유의미한 차이 없음 (둘 다 동기 실행으로 이벤트 루프를 짧게 점유) | 벤치마크상 빠르다고 알려졌으나, 이 앱 규모(로컬 단일 사용자, 환자 소수, 페이지네이션 없음)에서는 판정 요인이 아님 |
| 프로젝트 원칙 부합 | “의존성 최소화(런타임 2개 유지)”, “외부 DB 없이 즉시 실행”, “빌드 단계 없음” 전부 유지 | 의존성 최소화 원칙 위반 → [tech-stack.md](../tech-stack.md) 규칙상 **문서에 허용 여부와 이유를 먼저 기록하고 사용자 승인**이 필요 |

### 로컬 확인 결과 (2026-12-11, 코드 변경 없이 인라인 실행)

- `node -v` → `v26.15.0`. 아래 확인은 이 환경에서 수행했고, 프로젝트 최소
  요구는 `engines.node >= 24`다.
- `new DatabaseSync(':memory:')`로 테이블 생성 후 `prepare("INSERT ... VALUES (?)").run()`,
  `prepare("SELECT ...").all()/get()`가 정상 동작함을 확인했다.
  `run()` 결과는 `{ changes, lastInsertRowid }`를 반환한다.
- `StatementSync`에는 `iterate()`도 있어 대량 조회 시 커서 방식도 가능하다.
- Node 24 문서(공식 API 문서 기준)에서도 `DatabaseSync(path, options)`의
  `:memory:` 경로, `prepare()` 컴파일, `enableForeignKeyConstraints` 기본값
  `true`, `timeout`(busy timeout, 기본 0)를 확인했다.

## 4. 평가 (이 프로젝트 맥락에서)

결정 요인은 성능이 아니라 **의존성과 빌드 복잡성**이다.

- 이 앱은 로컬 단일 프로세스, 단일 사용자, 소량 데이터를 전제한다
  ([non-goals.md](../non-goals.md): 검색·페이지네이션 없음). 동기 SQLite
  쿼리의 블로킹 시간은 무시할 수준이며 두 후보의 성능 차이는 드러나지 않는다.
- 규모가 작으므로 `better-sqlite3`의 풍부한 헬퍼(트랜잭션 래퍼, `pragma()` 등)는
  과잉이다. 꼭 필요한 `prepare/run/get/all`은 `node:sqlite`에도 있다.
- 반면 `node:sqlite`의 experimental 상태는 실제 비용이다. 다만 노출되는 API를
  `src/db.ts` 같은 얇은 경계 뒤로 격리하면, 향후 Node가 API를 바꿔도 수정
  범위를 그 파일 하나로 묶을 수 있다.
- `better-sqlite3`를 고르면 이득(안정 API, 트랜잭션 편의)보다 비용(의존성
  1개 추가, 네이티브 빌드/ABI 결합, SSOT 예외 승인)이 커진다. 현 시점의
  요구 수준에서는 정당화하기 어렵다.

## 5. 권고안

**후보 A(`node:sqlite`) 채택을 권고한다.** 단, 이 문서는 검토 기록이며
최종 결정은 후속 단계에서 SSOT를 수정할 때 확정한다.

권고 조건:

1. 사용 API는 `DatabaseSync`, `prepare().run/get/all`, `exec()`(스키마 생성과
   트랜잭션) 정도로 제한하고, 호출부는 `src/db.ts` 경계를 통해서만 접근한다.
2. 사용자 입력은 반드시 `?` 바인딩 파라미터로 전달한다 (문자열 연결 금지).
   severity 필터도 SQL `WHERE` + 파라미터로 수행해 Phase 1 계약을 그대로 잇는다.
3. 다중 쓰기는 `BEGIN/COMMIT`으로 묶고, 실패 시 롤백을 명시한다.
4. busy timeout 기본값이 0이므로, 동시 쓰기 경합이 현실화되는지는 Phase 3
   명세에서 확인할 것 (단일 프로세스 전제에서는 경합이 거의 발생하지 않는다).
5. Node 24에서 experimental 경고가 나올 수 있음을 허용한다. 경고를 없애기 위해
   외부 드라이버를 추가하지 않는다 (기존 tech-stack 기록과 동일).

`better-sqlite3` 재검토 조건: `node:sqlite`의 API 변경/제약이 Phase 3 요구를
막는 것이 구체적으로 드러날 때. 그때는 이 문서를 갱신하고, 의존성 추가를
[tech-stack.md](../tech-stack.md)와 [roadmap.md](../roadmap.md)에 먼저 기록한 뒤 진행한다.

## 6. Phase 3 명세로 넘길 미결정 사항

구현 전에 `sdd-feature-spec` 스킬의 질문 게이트에서 확정할 것들이다.

- `severity` 컬럼을 [glossary.md](../glossary.md)의 `Patient` 필드 표에 반영할지
  (현재 표에는 없음. Phase 1 요구사항은 Phase 3에서 확정한다고 명시)
- `created_at` 표현: ISO 문자열 TEXT vs 정수(epoch) — API의 `createdAt` 계약과 맞출 것
- `prescriptions` 테이블을 Phase 3에서 지금 만들지, Phase 8(처방전 기록)까지 미룰지
  (roadmap Phase 3 문구는 “두 테이블 생성”으로 적혀 있음)
- DB 디렉터리(`data/`)가 없을 때 생성 책임과, 경로를 상수로 둘지 환경변수로 열지
- WAL 모드 사용 여부 (단일 프로세스 전제면 불필요할 가능성이 높음)
- 테스트 전략: 단위 테스트는 `:memory:`, 영속성(재시작 후 유지)은 임시 파일로 검증

## 7. 다음 단계 (이 문서의 범위 밖)

1. 사용자 검토·승인 (이 문서)
2. `specs/tech-stack.md`와 `specs/roadmap.md`를 SSOT로 먼저 수정
3. `sdd-feature-spec` 스킬을 호출해 Phase 3 명세 작성 후 구현·테스트
