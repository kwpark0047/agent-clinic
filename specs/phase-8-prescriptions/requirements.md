# Phase 8 요구사항 — 처방전 기록

## 목표

환자 상세 페이지에서 처방(컨텍스트 주입 내용)을 기록하고, 저장된 처방 이력을
최신순으로 표시한다. 기록한 처방은 새로고침 후에도 상세 페이지에 남는다.

## 이번 Phase 범위 (In Scope)

1. **DB 접근 (`src/db.ts`)**
   - `Prescription` 타입: `{ id, patientId, content, createdAt }`.
   - `insertPrescription(db, patientId, content, createdAt)`: `?` 바인딩만 사용하고
     생성된 `id`를 반환한다.
   - `listPrescriptions(db, patientId)`: 해당 환자의 처방을 `id` 내림차순(최신순)으로
     조회해 `Prescription[]`로 반환한다 (`patient_id` → `patientId`,
     `created_at` → `createdAt` 매핑 포함).
   - 스키마 변경 없음 (Phase 3의 `prescriptions` 테이블 재사용).
2. **상세 페이지 (`src/views/patient-detail.ts`)**
   - 서명: `patientDetailPage(patient, options)` —
     `options = { prescriptions?, error?, content? }`.
   - 처방 폼: `POST /patients/<id>/prescriptions`, `textarea` 이름 `content`
     (라벨 "처방 내용 (컨텍스트 주입)", `required`).
   - 오류가 있으면 `<p role="alert">`로 표시하고 입력한 내용을 textarea에 유지한다.
   - 처방 이력 섹션: 최신순 목록. 각 항목은 내용(이스케이프)과 기록일
     (`YYYY-MM-DD`). 이력이 없으면 "아직 처방 이력이 없습니다."를 표시한다.
   - 환자 정보·증상 표시 등 Phase 7 내용은 그대로 유지한다.
3. **라우트 (`src/routes/pages.ts`)**
   - `GET /patients/:id`: 상세에 `listPrescriptions(db, id)`를 함께 전달한다.
   - `POST /patients/:id/prescriptions`:
     - ID가 잘못됐거나 환자가 없으면 404 페이지를 반환한다 (저장 없음).
     - `content`를 읽어 trim하고, 비어 있으면 400으로 상세 페이지를 다시 렌더링한다
       (오류 메시지 "처방 내용을 입력해 주세요.", 이력·입력값 유지).
     - 유효하면 `insertPrescription` 후 상세 페이지로 302 리다이렉트한다.
4. **테스트**
   - `src/patients-pages.test.ts`: 처방 저장·최신순 표시·빈 내용 400·없는 환자 404·
     XSS 이스케이프를 검증한다.
   - `src/db.test.ts`: 임시 파일 DB에서 처방이 재개방 후에도 유지되는지 검증한다.

## 화면 명세 — `GET /patients/:id` (Phase 7 확장)

| 항목 | 내용 |
| --- | --- |
| 상태 코드 | 200 (존재) / 404 (없음·잘못된 ID) |
| Content-Type | `text/html` |
| 본문 구성 | 환자 정보(Phase 7) → 처방 폼 → 처방 이력 (최신순) |
| 빈 이력 문구 | `아직 처방 이력이 없습니다.` |

## API 명세 — `POST /patients/:id/prescriptions`

| 항목 | 내용 |
| --- | --- |
| 요청 | 폼 필드 `content` (텍스트) |
| 성공 | 302 → `GET /patients/<id>` |
| 빈 내용 | 400, 상세 페이지 재렌더링 (오류 메시지 + 이력 유지) |
| 없는 환자·잘못된 ID | 404 HTML 페이지, 저장 없음 |

## 데이터

- `prescriptions` 테이블 (Phase 3): `id`, `patient_id` (FK), `content`, `created_at`.
- 처방은 추가 전용(append-only)이다. 수정·삭제 기능은 넣지 않는다 ([glossary.md](../glossary.md)).
- 처방 종류는 컨텍스트 주입만 다룬다. 종류 선택 필드는 두지 않는다.

## 비기능 요구사항

- 새 의존성을 추가하지 않는다. SQL은 `?` 바인딩만 쓴다.
- 사용자 입력(처방 내용)은 반드시 이스케이프해 표시한다.
- TypeScript `strict` 타입 에러 0건, `any` 없음.
- 테스트는 `:memory:` / 임시 파일 DB를 사용해 실제 `data/clinic.db`를 건드리지 않는다.

## 제외 범위 (Out of Scope)

- 처방 수정·삭제 (MVP 범위 밖, append-only)
- `/clear` 처방 (범위 밖 후속)
- 공통 500 템플릿 등 오류 정리 (Phase 9)
- 핵심 경로 시나리오 테스트 정리 (Phase 10)

## 수용 기준

1. **Given** 접수된 환자가 있을 때, **When** 상세 페이지에서 유효한 처방을 기록하면,
   **Then** 상세 페이지로 리다이렉트되고 새로고침해도 해당 처방이 이력에 보인다.
2. **Given** 처방이 2건 있을 때, **When** 상세를 조회하면,
   **Then** 나중에 기록한 처방이 먼저 표시된다 (최신순).
3. **Given** 빈 처방 내용으로 기록을 요청하면, **Then** 400과 오류 메시지가 표시되고
   DB에 행이 생기지 않는다.
4. **Given** 존재하지 않는 환자에게 처방을 요청하면, **Then** 404가 반환되고
   DB에 행이 생기지 않는다.
5. **Given** HTML 태그가 포함된 처방 내용일 때, **Then** 상세 페이지에서 이스케이프되어
   표시된다 (태그가 실행되지 않는다).
6. **Given** 저장소를 새로 받았을 때, **When** `npm run typecheck && npm test`를
   실행하면, **Then** 타입 에러 0건이고 전체 테스트가 통과한다.
