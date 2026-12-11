# Phase 11 검증 — MVP 마무리

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

브라우저 수동 확인은 curl HTML 응답 확인으로 대체한다 (Phase 2~10과 동일).

## A. 환경·정적 검사

- [x] **A1. Node 버전**
  ```sh
  node -v
  ```
  기대: `v24` 이상.

- [x] **A2. 타입 검사·전체 테스트 회귀**
  ```sh
  npm run typecheck
  npm test
  ```
  기대: exit code 0, 전체 테스트 통과.

## B. 재시작 후 데이터 유지 (임시 서버, 실DB 미접촉)

임시 디렉터리에서 서버를 실행해 접수·처방 후 재기동한다.

- [x] **B1. 임시 서버 준비와 1차 기동**
  ```sh
  rm -rf /tmp/opencode/clinic-mvp-check
  mkdir -p /tmp/opencode/clinic-mvp-check
  cp -r src public package.json /tmp/opencode/clinic-mvp-check/
  ln -s "$PWD/node_modules" /tmp/opencode/clinic-mvp-check/node_modules
  cd /tmp/opencode/clinic-mvp-check
  SESSION_SECRET=mvp-check-secret PORT=3199 node src/server.ts > server1.log 2>&1 &
  ```
  기대: 임시 디렉터리에 `data/clinic.db`가 생성된다.

- [x] **B2. 접수와 처방 기록**
  ```sh
  curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" -X POST \
    -d "name=mvp-check-agent&model=model-check&symptom=memory-loss&severity=medium" \
    http://localhost:3199/patients
  curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" -X POST \
    --data-urlencode "content=재시작확인처방" \
    http://localhost:3199/patients/1/prescriptions
  ```
  기대: `302 .../patients/1` 두 번.

- [x] **B3. 종료 후 재기동해 유지 확인**
  ```sh
  kill %1   # 서버 종료 후 같은 명령으로 재기동
  curl -s http://localhost:3199/ | grep -E "mvp-check-agent|model-check"
  curl -s http://localhost:3199/patients/1 | grep -E "재시작확인처방|기억 상실"
  ```
  기대: 재기동 후에도 목록·상세·처방이 유지된다.
  확인 후 임시 디렉터리를 제거한다.

## C. 개발 서버 클린 실행

- [x] **C1. `npm run dev` 서버 응답**
  ```sh
  curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
  curl -s http://localhost:3100/api/patients
  ```
  기대: `200`과 환자 목록 JSON.

- [x] **C2. 환경변수 없이 기동 실패 (명시 오류)**
  ```sh
  timeout 5 node src/server.ts   # SESSION_SECRET 미설정 상태
  ```
  기대: `SESSION_SECRET 환경변수가 필요합니다` 메시지와 함께 종료
  (Phase 12에서 검증됨, 본 Phase에서 재확인).

## D. mission 성공 기준 대조

- [x] **D1.** 접수하고 목록에서 확인 — Phase 5·6·10 시나리오와 B2로 확인.
- [x] **D2.** 상세에서 증상·처방 이력 확인 — Phase 7·8·10과 B3로 확인.
- [x] **D3.** 재시작 후 데이터 유지 — B3로 확인.
- [x] **D4.** 외부 서비스 없는 전체 흐름 — 로컬 모드 기준 B·C로 확인
  (구글 로그인 활성화 시 예외는 docs에 명시).

## E. 문서·이력

- [x] **E1.** README의 경로·명령이 실제 코드와 일치한다
  (`/`, `/patients/new`, `/patients/:id`, `/patients/:id/prescriptions`,
  `/api/patients`, `/login`, `/pico.min.css`, `/style.css`).
- [x] **E2.** `specs/roadmap.md`의 Phase 11 항목이 실제 결과와 일치한다.
- [x] **E3.** 커밋 메시지가 Conventional Commits 형식을 따른다.
- [x] **E4.** 코드 변경이 없으며 변경 범위는 `README.md`,
  `specs/phase-11-mvp/`, `specs/roadmap.md`에 한정된다.

## 실패 시 처리

| 증상 | 확인 |
| --- | --- |
| 임시 서버 기동 실패 | `server1.log` 확인, `node_modules` 링크 경로, `SESSION_SECRET` 설정 |
| 재기동 후 데이터 없음 | DB 경로가 실행 디렉터리 기준인지, 같은 디렉터리에서 재기동했는지 |
| README 경로 오류 | 실제 라우트(`src/app.ts`, `src/routes/pages.ts`)와 대조 |

## 완료 선언 조건

A~E의 필수 항목이 모두 체크되고, mission 성공 기준 4개가 대조되어야 한다.
확인하지 못한 항목이 있으면 완료로 보고하지 않고 미해결로 남긴다.

## 실행 결과 (2026-12-11)

| 항목 | 결과 | 근거 |
| --- | --- | --- |
| A1 | 통과 | `node -v` → v26.15.0 |
| A2 | 통과 | `npm run typecheck` → exit 0, `npm test` → 85 passed |
| B1 | 통과 | 임시 디렉터리 복사본 서버 기동, `data/clinic.db` 생성 (실DB 미접촉) |
| B2 | 통과 | 접수 `302 → /patients/1`, 처방 `302 → /patients/1` |
| B3 | 통과 | 재기동 후 목록(mvp-check-agent·model-check), 상세(기억 상실·재시작확인처방), API 행 유지 확인 후 임시 디렉터리 제거 |
| C1 | 통과 | 개발 서버(3100) `HOME 200`, API에 기존 환자 1건만 존재 |
| C2 | 통과 | `SESSION_SECRET` 없는 `node src/server.ts` → `server.ts:12` throw로 명시 종료 |
| D1 | 통과 | 접수→목록: Phase 5·6·10 시나리오와 B2로 확인 |
| D2 | 통과 | 상세 증상·처방 이력: Phase 7·8·10과 B3로 확인 |
| D3 | 통과 | 재시작 유지: B3로 확인 |
| D4 | 통과 | 로컬 모드 외부 연결 없음(B·C 확인). 구글 로그인 활성화 시 예외는 README·tech-stack에 명시 |
| E1 | 통과 | README 경로·명령을 실제 라우트와 대조해 일치 확인 |
| E2 | 통과 | roadmap Phase 11 체크 및 완료 상태 반영 (본 커밋) |
| E3 | 통과 | `docs:`/`feat:` Conventional Commits |
| E4 | 통과 | 코드 변경 없음. 변경 범위는 `README.md`, `specs/phase-11-mvp/`, `specs/roadmap.md`에 한정 |
