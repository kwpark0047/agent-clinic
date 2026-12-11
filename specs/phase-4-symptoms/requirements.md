# Phase 4 요구사항 — 증상 상수

## 목표

증상 5종의 id·표시 이름·설명을 `src/symptoms.ts` 한 곳에만 정의하고,
`Patient.symptom` 타입을 이 상수에서 도출된 값으로 고정한다.

## 이번 Phase 범위 (In Scope)

1. **증상 상수 모듈 (`src/symptoms.ts`)**
   - 5종을 순서가 있는 배열 상수로 정의한다. 각 항목은 `id`, `name`(표시 이름),
     `description`(설명)을 가진다.

     | id | 표시 이름 | 설명 |
     | --- | --- | --- |
     | `hallucination` | 할루시네이션 | 없는 사실을 그럴듯하게 만들어내는 현상 |
     | `context-rot` | 컨텍스트 부패 | 대화가 길어지며 초기 지시·정보가 희석되거나 오염되는 현상 |
     | `memory-loss` | 기억 상실 | 이전에 알던 정보나 지시를 잊는 현상 |
     | `instruction-ignoring` | 지시 무시 | 시스템/사용자 지시를 따르지 않는 현상 |
     | `tone-mismatch` | 톤 불일치 | 요구한 말투·형식과 다른 응답을 내는 현상 |

     (id와 의미는 [glossary.md](../glossary.md)의 예정표를 그대로 확정한다.)
   - `SymptomId`, `Symptom` 타입을 상수에서 도출한다.
   - 헬퍼: `isSymptomId(value)` 타입 가드, `getSymptom(id)` 조회.
2. **타입 연결**
   - `Patient.symptom`의 타입을 `string`에서 `SymptomId`로 바꾼다
     (`src/routes/patients.ts`).
   - `src/db.ts`의 행 타입도 `SymptomId`로 맞춘다. DB 스키마는 변경하지 않는다
     (`symptom TEXT` 유지 — 기존 DB 파일과 호환, 허용값 보장은 앱 계층에서 한다).
   - 기존 테스트의 증상 리터럴(`"hallucination"` 등)은 확정 id와 같아 그대로 둔다.
3. **문서 확정**
   - `specs/glossary.md`의 "id는 Phase 4에서 확정" 문구를 확정 상태로 고친다.
4. **테스트**
   - `src/symptoms.test.ts`: 5종·고유 id·필수 필드·헬퍼 동작을 검증한다.

## 제외 범위 (Out of Scope)

- 접수 폼의 증상 선택 UI (Phase 5) — 이 Phase에서는 상수와 타입만 확정한다.
- 상세 페이지에서의 증상 표시 이름 사용 (Phase 7).
- DB CHECK 제약 추가와 마이그레이션 (기존 `CREATE TABLE IF NOT EXISTS` DB와 충돌 방지;
  입력 검증은 Phase 5 폼 처리에서 한다).

## 수용 기준

1. **Given** `src/symptoms.ts`를 읽으면, **Then** 증상 5종의 id·표시 이름·설명이
   이 파일에만 정의되어 있다.
2. **Given** 허용 id로 `isSymptomId`를 호출하면, **Then** `true`이고 허용하지 않는
   값이면 `false`다.
3. **Given** `getSymptom("hallucination")`을 호출하면, **Then** 표시 이름
   "할루시네이션"을 가진 항목이 반환된다.
4. **Given** `npm run typecheck`를 실행하면, **Then** 타입 에러 0건이다
   (`Patient.symptom: SymptomId`가 전체에 전파된다).
5. **Given** `npm test`를 실행하면, **Then** 기존 테스트와 새 증상 테스트가 모두 통과한다.
