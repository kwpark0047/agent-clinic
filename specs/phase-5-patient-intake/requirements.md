# Phase 5 요구사항 — 환자 접수

## 목표

`GET /patients/new` 접수 폼으로 환자를 등록하면 DB에 저장되고
상세 페이지 경로(`GET /patients/:id`, Phase 7)로 리다이렉트된다.

## 결정 기록

- roadmap의 폼 항목은 이름·모델명·증상만 적지만, DB 스키마(Phase 3)의
  `severity NOT NULL`과 Phase 1 심각도 필터 계약 때문에 심각도 선택을 폼에
  포함한다. 심각도를 임의 기본값으로 채우지 않는다.
- 검증 실패 시 리다이렉트하지 않고 같은 폼을 `400`으로 다시 렌더링하며
  입력값을 유지한다 (Phase 9의 공통 처리와 같은 방식).

## 이번 Phase 범위 (In Scope)

1. **이스케이프 헬퍼 (`src/views/escape.ts`)**
   - `escapeHtml(value)`: `&`, `<`, `>`, `"`, `'`를 이스케이프한다.
   - 사용자 입력을 화면에 넣는 모든 곳은 이 헬퍼를 거친다 (tech-stack 규칙).
2. **접수 폼 화면 (`src/views/patient-form.ts`)**
   - 제목: `환자 접수 | Agent Clinic`.
   - 필드: 이름(`name`, text, 필수), 모델명(`model`, text, 필수),
     증상(`symptom`, select — Phase 4 `SYMPTOMS` 5종, 표시 이름으로 노출),
     심각도(`severity`, select — `SEVERITIES` 4종, 한글 라벨).
   - 오류가 있으면 오류 문구를 폼 위에 표시하고 입력값을 유지한다.
3. **심각도 라벨 (`src/routes/patients.ts`)**
   - `SEVERITY_LABELS`: critical=심각, high=높음, medium=보통, low=낮음.
     폼·목록·상세가 같은 라벨을 쓴다.
4. **페이지 라우트 (`src/routes/pages.ts`)**
   - `GET /patients/new`: 접수 폼 HTML 200.
   - `POST /patients`: 폼 파싱 후 검증.
     - 이름·모델명: trim 후 빈 값이면 오류.
     - 증상: `isSymptomId`가 아니면 오류. 심각도: `isPatientSeverity`가 아니면 오류.
     - 오류 시: `400` + 폼 재렌더링(오류 문구, 입력값 유지).
     - 성공 시: `insertPatient`로 저장하고 `302`로 `/patients/<id>`에 리다이렉트.
   - `createdAt`은 서버에서 현재 시각 ISO 8601로 생성한다.
5. **앱 연결 (`src/app.ts`)**
   - 페이지 라우트를 마운트한다. `/patients/new`는 이후 Phase의
     `GET /patients/:id`보다 먼저 매칭되도록 등록 순서를 지킨다.
6. **테스트 (`src/patients-pages.test.ts`)**
   - 폼 렌더링(증상·심각도 선택지), 정상 접수 후 DB 저장·리다이렉트,
     검증 실패 3종(이름 빈 값, 잘못된 증상, 잘못된 심각도).

## 제외 범위 (Out of Scope)

- 환자 목록 화면 표시 (Phase 6) — 홈은 기존 자리표시를 유지한다.
- 상세 페이지 본문 (Phase 7) — 이번 Phase에서는 리다이렉트 경로만 확정한다.
- 처방 폼·이력 (Phase 8).
- 공통 500 템플릿 (Phase 9).

## 수용 기준

1. **Given** 서버가 실행 중일 때, **When** `GET /patients/new`를 요청하면,
   **Then** 이름·모델명 입력과 증상·심각도 선택지를 가진 폼이 200으로 열린다.
2. **Given** 유효한 입력으로 `POST /patients`를 보내면, **Then** DB에 행이 저장되고
   응답은 `/patients/<id>`로의 302 리다이렉트다.
3. **Given** 이름이 비어 있거나, **Then** 400과 오류 문구가 표시되고 모델명 입력값이 유지된다.
4. **Given** 정의되지 않은 증상이나 심각도를 보내면, **Then** 400과 오류 문구가 표시된다.
5. **Given** 이름을 `<script>`처럼 입력하면, **Then** 폼 재렌더링 시 이스케이프되어 나온다.
6. **Given** `npm run typecheck && npm test`를 실행하면, **Then** 타입 에러 0건이고
   전체 테스트가 통과한다.
