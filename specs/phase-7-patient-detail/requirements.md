# Phase 7 요구사항 — 환자 상세와 404

## 목표

Phase 5 접수의 리다이렉트 목적지이자 Phase 6 목록 링크의 도착지인
환자 상세 페이지를 완성하고, 존재하지 않는 ID는 404 페이지로 안내한다.

## 이번 Phase 범위 (In Scope)

1. **DB 조회 (`src/db.ts`)**
   - `getPatientById(db, id)`: `?` 바인딩으로 1행을 조회해 `Patient | undefined` 반환.
   - `listPatients`의 행 매핑과 같은 형태(`created_at` → `createdAt`).
2. **상세 화면 (`src/views/patient-detail.ts`, 신규)**
   - `patientDetailPage(patient)`: 공통 레이아웃, 타이틀 `{이름} | Agent Clinic`.
   - 표시 항목: 이름, 모델명, 증상 이름+설명(`SYMPTOMS` 상수, Phase 4),
     심각도 라벨(`SEVERITY_LABELS`), 접수일(`createdAt` 날짜 부분).
   - 사용자 입력(이름·모델)은 `escapeHtml` 적용. 타이틀의 이름도 이스케이프한다.
   - 목록으로 돌아가는 링크(`/`).
3. **라우트 (`src/routes/pages.ts`)**
   - `GET /patients/:id` 등록(기존 `/patients/new` 뒤에 둬도 정적 경로가 우선 매칭됨).
   - `:id`가 양의 정수 형식이 아니거나(`abc`, `0`, 음수) DB에 없으면
     공통 404 페이지(`notFoundPage`)를 404 상태로 반환한다.
4. **테스트 (`src/patients-pages.test.ts`)**
   - 상세 200: 이름·모델·증상 이름/설명·심각도·접수일 포함.
   - 없는 ID·잘못된 형식 ID → 404 + 공통 404 문구.
   - 상세의 XSS 이스케이프(본문과 타이틀 모두 원본 태그 없음).

## 화면 명세 — `GET /patients/:id`

| 항목 | 내용 |
| --- | --- |
| 상태 코드 | 200 (존재) / 404 (없음·잘못된 ID) |
| Content-Type | `text/html` |
| 타이틀 | `{환자 이름} \| Agent Clinic` |
| 본문 | 이름, 모델명, 증상 이름+설명, 심각도, 접수일, 목록 링크 |

## 비기능 요구사항

- 새 의존성 없음. SQL은 `?` 바인딩만 사용한다.
- `any` 없이 타입 0건. 상세에서 사용하는 증상 표시는 `getSymptom`만 거친다.

## 제외 범위 (Out of Scope)

- 처방 폼과 이력 표시 (Phase 8) — 상세에 이력 섹션은 만들지 않는다.
- 공통 404/500 템플릿 정리는 Phase 9 (404 페이지는 Phase 2 것 재사용).

## 수용 기준

1. **Given** DB에 환자가 있을 때, **When** `GET /patients/:id`를 요청하면,
   **Then** 200 상세 페이지에 이름·모델·증상 이름과 설명·심각도·접수일이 표시된다.
2. **Given** 존재하지 않는 ID일 때, **When** 상세 경로에 접근하면,
   **Then** 404 HTML 페이지가 반환된다.
3. **Given** `:id`가 숫자 형식이 아니거나 0일 때, **When** 접근하면,
   **Then** 404 HTML 페이지가 반환된다 (500 아님).
4. **Given** 이름에 `<script>`가 포함된 환자일 때, **When** 상세를 열면,
   **Then** 이스케이프된 텍스트로만 표시된다.
5. **Given** Phase 5로 접수한 환자일 때, **When** 리다이렉트된 상세 경로를 열면,
   **Then** 접수한 내용 그대로 상세 페이지가 열린다.
6. **Given** 저장소를 새로 받았을 때, **When** `npm run typecheck && npm test`를
   실행하면, **Then** 타입 에러 0건이고 전체 테스트가 통과한다.
