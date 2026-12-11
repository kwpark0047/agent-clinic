# Phase 4 구현 계획 — 증상 상수

## Step 1. 증상 상수 모듈 작성

- [x] `src/symptoms.ts`에 증상 5종(`id`, `name`, `description`) 배열 상수 정의
- [x] `SymptomId`, `Symptom` 타입 도출
- [x] `isSymptomId`, `getSymptom` 헬퍼 구현

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 없이 모듈이 로드된다.

## Step 2. Patient 타입 연결

- [x] `src/routes/patients.ts`의 `Patient.symptom`을 `SymptomId`로 변경
- [x] `src/db.ts` 행 타입의 `symptom`을 `SymptomId`로 맞추고 매핑 유지
- [x] `specs/glossary.md`의 id 확정 문구 갱신

**검증**

```sh
npm run typecheck
npm test
```

**완료 조건:** 타입 에러 0건이고 기존 테스트(17개)가 그대로 통과한다.

## Step 3. 증상 테스트 작성

- [x] `src/symptoms.test.ts`에 5종·고유성·헬퍼 테스트 추가

**검증**

```sh
npm test
grep -rn "할루시네이션" src/   # symptoms.ts에서만 나와야 한다
```

**완료 조건:** 증상 표시 이름이 `src/symptoms.ts` 한 곳에만 존재한다.

## 작업 순서 요약

Step 1 → Step 2 → Step 3. 같은 파일을 만지는 구간이 없어 Step 2·3의 테스트는
Step 1 이후에 실행한다.

## 진행 상태

- [x] Step 1. 증상 상수 모듈 작성
- [x] Step 2. Patient 타입 연결
- [x] Step 3. 증상 테스트 작성
