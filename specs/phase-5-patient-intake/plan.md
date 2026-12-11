# Phase 5 구현 계획 — 환자 접수

## Step 1. 이스케이프 헬퍼와 심각도 라벨

- [x] `src/views/escape.ts`에 `escapeHtml` 구현
- [x] `src/routes/patients.ts`에 `SEVERITY_LABELS` 추가

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 2. 접수 폼 화면

- [x] `src/views/patient-form.ts`에 `intakeFormPage({ error, values })` 구현
- [x] 증상 선택지는 `SYMPTOMS`, 심각도 선택지는 `SEVERITIES`/`SEVERITY_LABELS` 사용
- [x] 입력값 유지와 오류 표시, 모든 사용자 입력에 `escapeHtml` 적용

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 3. 페이지 라우트와 앱 연결

- [x] `src/routes/pages.ts`에 `GET /patients/new`, `POST /patients` 구현
- [x] `src/app.ts`에 페이지 라우트 마운트

**검증**

```sh
npm run typecheck
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/patients/new
curl -s -o /dev/null -w "%{http_code}\n" -d "name=&model=model-a&symptom=hallucination&severity=high" http://localhost:3100/patients
```

**완료 조건:** 폼 200, 빈 이름 전송 시 400.

## Step 4. 테스트

- [x] `src/patients-pages.test.ts`에 폼·접수 성공·검증 실패 테스트 추가

**검증**

```sh
npm test
```

**완료 조건:** 전체 테스트 통과.

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4. Step 3과 4는 같은 라우트를 검증하므로 순차다.

## 진행 상태

- [x] Step 1. 이스케이프 헬퍼와 심각도 라벨
- [x] Step 2. 접수 폼 화면
- [x] Step 3. 페이지 라우트와 앱 연결
- [x] Step 4. 테스트
