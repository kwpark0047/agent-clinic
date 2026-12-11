# Phase 8 구현 계획 — 처방전 기록

## Step 1. DB 처방 함수 추가

- [ ] `src/db.ts`에 `Prescription` 타입, `insertPrescription`, `listPrescriptions` 추가
      (`?` 바인딩, `id` 내림차순, `patient_id`/`created_at` 매핑)

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 2. 상세 페이지에 처방 폼·이력 추가

- [ ] `src/views/patient-detail.ts` 시그니처를
      `patientDetailPage(patient, options)`로 확장
      (`{ prescriptions?, error?, content? }`)
- [ ] 처방 폼(`POST /patients/<id>/prescriptions`, textarea `content`)과
      오류 표시(`role="alert"`, 입력값 유지) 추가
- [ ] 처방 이력 섹션 추가 (최신순, 빈 이력 문구 "아직 처방 이력이 없습니다.",
      내용은 `escapeHtml`, 날짜는 `YYYY-MM-DD`)

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건.

## Step 3. 처방 라우트 연결

- [ ] `src/routes/pages.ts`: `GET /patients/:id`가 `listPrescriptions`를 전달
- [ ] `POST /patients/:id/prescriptions` 추가
      (없는 환자·잘못된 ID → 404, 빈 내용 → 400 재렌더링, 유효 → 저장 후 302)

**검증**

```sh
npm run typecheck
npm test
```

**완료 조건:** 타입 에러 0건, 기존 테스트 회귀 없음.

## Step 4. 테스트 추가

- [ ] `src/patients-pages.test.ts`: 처방 저장(302 + 상세 표시), 최신순 순서,
      빈 내용 400 + 행 없음, 없는 환자 404, XSS 이스케이프 테스트 추가
- [ ] `src/db.test.ts`: 임시 파일 재개방 시 처방 행 유지 검증 추가

**검증**

```sh
npm test
```

**완료 조건:** 전체 테스트 통과 (실제 `data/clinic.db` 미접촉).

## Step 5. 문서 완료 표시

- [ ] `validation.md` 실행 결과 기록 (curl + Vitest 근거)
- [ ] `specs/roadmap.md` Phase 8 체크 및 완료 상태 기록

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4 → Step 5 (전부 순차, 같은 파일을 만지는 구간이 많음)

## 진행 상태

- [ ] Step 1. DB 처방 함수 추가
- [ ] Step 2. 상세 페이지에 처방 폼·이력 추가
- [ ] Step 3. 처방 라우트 연결
- [ ] Step 4. 테스트 추가
- [ ] Step 5. 문서 완료 표시
