# Phase 7 구현 계획 — 환자 상세와 404

## Step 1. DB 단건 조회 추가

- [x] `src/db.ts`에 `getPatientById(db, id)` 추가 (`?` 바인딩, 없으면 `undefined`)

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 2. 상세 화면 뷰 작성

- [x] `src/views/patient-detail.ts` 신규: `patientDetailPage(patient)`
      (모델·증상 이름/설명·심각도·접수일, 전부 이스케이프, 목록 링크)

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 3. 상세 라우트 연결

- [x] `src/routes/pages.ts`에 `GET /patients/:id` 추가
      (양의 정수 아님/없음 → `notFoundPage()` 404)

**검증**

```sh
npm run typecheck
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/patients/999999
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/patients/abc
```

**완료 조건:** 없는 ID와 잘못된 형식 ID 모두 404.

## Step 4. 테스트 작성

- [x] `src/patients-pages.test.ts`에 상세 200/404/잘못된 ID/XSS 테스트 추가

**검증**

```sh
npm test
```

**완료 조건:** 전체 테스트 통과.

## Step 5. 문서 마감

- [x] `specs/phase-7-patient-detail/validation.md` 실행 결과 기록
- [x] `specs/roadmap.md` Phase 7 체크 + Phase 4 두 번째 체크박스(폼·상세 같은 상수 사용) 체크

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4 → Step 5 (순차. Step 3이 Step 1·2에 의존)

## 진행 상태

- [x] Step 1. DB 단건 조회 추가
- [x] Step 2. 상세 화면 뷰 작성
- [x] Step 3. 상세 라우트 연결
- [x] Step 4. 테스트 작성
- [x] Step 5. 문서 마감
