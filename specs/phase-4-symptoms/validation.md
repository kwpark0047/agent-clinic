# Phase 4 검증 — 증상 상수

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

이번 Phase는 화면을 바꾸지 않으므로 브라우저 수동 확인 그룹은 포함하지 않는다.

## A. 환경·정적 검사

- [ ] **A1. Node 버전**
  ```sh
  node -v
  ```
  기대: `v24` 이상.

- [ ] **A2. 타입 검사**
  ```sh
  npm run typecheck
  ```
  기대: exit code 0, 에러 0건.

## B. 서버 회귀

- [ ] **B1. 환자 API 회귀**
  ```sh
  curl -s http://localhost:3100/api/patients
  ```
  기대: `200`과 `{success:true,data:{patients:[...]}}` 형식. (포트 3000 점유 시 3100 사용)

## E. 문서·이력

- [ ] **E1.** `specs/roadmap.md`의 Phase 4 항목이 실제 구현과 일치한다.
- [ ] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [ ] **E3.** 증상 표시 이름이 `src/symptoms.ts` 한 곳에만 존재한다.
  ```sh
  grep -rn "할루시네이션" src/
  ```
  기대: `symptoms.ts`에서만 출력된다.

## F. 자동 테스트

- [ ] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [ ] **F2. 증상 상수 테스트**
  `src/symptoms.test.ts`가 5종·고유 id·헬퍼를 검증한다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 타입 에러 (`string`에 `SymptomId` 대입) | 테스트 픽스처의 증상 리터럴이 확정 id인지 |
| 표시 이름이 여러 파일에 나옴 | 하드코딩된 이름을 상수 참조로 교체 |
| 기존 DB 파일 오류 | 스키마를 바꾸지 않았는지 (`CREATE TABLE IF NOT EXISTS`) |

## 완료 선언 조건

requirements의 수용 기준 1~5가 모두 확인되고 A·B·E·F가 통과해야 완료다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과

(작성 시점: 미실행)
