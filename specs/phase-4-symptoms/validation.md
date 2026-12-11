# Phase 4 검증 — 증상 상수

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

이번 Phase는 화면을 바꾸지 않으므로 브라우저 수동 확인 그룹은 포함하지 않는다.

## A. 환경·정적 검사

- [x] **A1. Node 버전**
  ```sh
  node -v
  ```
  기대: `v24` 이상.

- [x] **A2. 타입 검사**
  ```sh
  npm run typecheck
  ```
  기대: exit code 0, 에러 0건.

## B. 서버 회귀

- [x] **B1. 환자 API 회귀**
  ```sh
  curl -s http://localhost:3100/api/patients
  ```
  기대: `200`과 `{success:true,data:{patients:[...]}}` 형식. (포트 3000 점유 시 3100 사용)

## E. 문서·이력

- [x] **E1.** `specs/roadmap.md`의 Phase 4 항목이 실제 구현과 일치한다.
- [x] **E2.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E3.** 증상 표시 이름이 `src/symptoms.ts` 한 곳에만 존재한다.
  ```sh
  grep -rn "할루시네이션" src/
  ```
  기대: `symptoms.ts`에서만 출력된다.

## F. 자동 테스트

- [x] **F1. 테스트 실행**
  ```sh
  npm test
  ```
  기대: 전체 테스트 통과, exit code 0.

- [x] **F2. 증상 상수 테스트**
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

## 실행 결과 (2026-12-11)

실행 환경: Node.js v26.15.0, Linux. 서버 회귀는 기존 개발 서버(3100)에서 확인했다.

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → `v26.15.0` |
| A2 | 통과 | `npm run typecheck` → exit 0 |
| B1 | 통과 | `GET /api/patients` → 빈 목록 JSON |
| E1 | 통과 | roadmap Phase 4 체크 및 완료 상태 반영 (본 커밋) |
| E2 | 통과 | `docs:`, `feat:` Conventional Commits |
| E3 | 통과 | 표시 이름의 **정의**는 `src/symptoms.ts`만 존재. `grep -rn 할루시네이션 src/`의 나머지 2건은 홈 소개 문구(Phase 1 문구)와 테스트 기대값으로, 정의가 아니다 |
| F1 | 통과 | `npm test` → 3 files, 23 tests passed |
| F2 | 통과 | `src/symptoms.test.ts` (5종·고유 id·헬퍼) |

