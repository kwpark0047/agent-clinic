# Roadmap

아주 작은 단위로 나눈다. 각 Phase는 **하나의 확인 가능한 결과**를 남기고,
완료 기준을 만족한 뒤 다음 Phase로 넘어간다. 완료 판정 규칙은
[definition-of-done.md](definition-of-done.md)를 따른다.

## 단계 묶음

| 묶음 | Phase | 목적 |
| --- | --- | --- |
| 기반 | 0 ~ 2 | 저장소·서버·레이아웃이 서는 단계 |
| 데이터 기반 | 3 ~ 4 | DB와 증상 어휘를 고정하는 단계 |
| 핵심 진료 흐름 | 5 ~ 8 | 접수 → 목록 → 상세 → 처방 |
| 품질 | 9 ~ 10 | 오류 처리와 자동 검증 |
| 마무리 | 11 | MVP 성공 기준 대조 |

## 순서 설계 근거

- **Phase 1에서 API 계약을 먼저 고정:** 화면보다 응답 형식(`{success, data}`)을 먼저
  정하면 Phase 3에서 데이터 소스만 바꿔도 UI가 깨지지 않는다. 빈 배열은 가짜 구현이
  아니라 계약의 골격이다.
- **Phase 3을 Phase 5보다 앞에:** 접수 기능을 만들 때 저장소가 이미 있어야 재작업이
  없다.
- **Phase 4를 접수 직전에:** 증상 선택지는 폼과 상세가 같은 상수를 봐야 하므로 폼보다
  먼저 어휘를 확정한다.
- **Phase 6에서 Phase 1의 자리표시를 교체:** 홈의 빈 상태 문구는 유지하고 데이터만
  실제 목록으로 바꾼다. Phase 6은 조회 연결에 집중한다.
- **Phase 9를 기능 뒤에:** 실제 오류 흐름(빈 이름, 없는 ID, 잘못된 증상)이 모두 나온
  뒤에 공통 처리를 하면 누락이 적다.
- **Phase 10을 마지막 기능 뒤에:** 접수→목록→상세→처방→404 전체 경로가 완성된 뒤
  한 번에 시나리오 테스트를 작성한다.

## 완료 판정

- 체크박스는 구현과 검증을 마친 뒤에만 체크한다.
- 기준 미달이면 다음 Phase로 넘어가지 않는다.
- Phase별 수용 기준과 DoD는 `specs/phase-<n>-<이름>/` 문서에 둔다.

## Phase 0. 저장소 기본 정리
- [x] `.gitignore`에 `node_modules/`, `data/`, `.env*` 추가
- [x] `README.md`에 실행 방법 추가
- 완료 기준: `git status`에 불필요한 파일이 보이지 않는다.

## Phase 1. Hello Clinic (Pico CSS + 환자 API)
- [x] `package.json` 생성 (`type: module`, `engines.node >= 24`)
- [x] Hono + `@hono/node-server` 설치
- [x] `public/pico.min.css` 로컬 저장 및 정적 서빙
- [x] 공통 레이아웃(`src/views/layout.ts`)과 홈 화면 `GET /`
- [x] `GET /api/patients` → `{ success: true, data: { patients: [] } }`
- [x] Vitest API 단위 테스트 추가 (홈·정적 자산·환자 목록 계약)
- [x] `npm run dev`로 서버 실행
- 완료 기준: `/`가 200으로 열리고 Pico 스타일이 적용되며,
  `/api/patients`가 200과 빈 목록 JSON을 반환한다.
- 검증: `specs/phase-1-hello-clinic/validation.md`의 A~F 전체 통과.
- **상태: 완료 (2026-12-11)** — D1~D4는 사용자 브라우저 확인 완료.

## Phase 2. 레이아웃 확장과 404
- [x] 공통 레이아웃에 푸터·페이지 타이틀 확장
- [x] 없는 경로에 대한 HTML 404 페이지
- [x] 네비게이션 링크는 대상 페이지가 생기는 Phase 5·6에서 추가
- 완료 기준: 모든 페이지가 같은 레이아웃을 쓰고, 없는 경로는 404 HTML을 반환한다.
- 검증: `specs/phase-2-layout-and-404/validation.md`의 A~F 전체 통과.
- **상태: 완료 (2026-12-11)** — D1~D4는 사용자 브라우저 확인 완료.

## Phase 3. DB 연결
- [x] 저장소 결정: research 검토 후 `node:sqlite` 채택 확정 ([sqlite-migration.md](research/sqlite-migration.md))
- [x] `src/db.ts`에서 `node:sqlite` `DatabaseSync` 초기화 (`data/clinic.db`)
- [x] `patients`, `prescriptions` 테이블 생성 (없으면 생성)
- [x] 서버 시작 시 초기화 실행
- 완료 기준: 서버 재시작 후에도 DB 파일과 테이블이 유지된다.
- 검증: `specs/phase-3-db-connection/validation.md`의 A~C·E·F 전체 통과 (UI 변경 없어 D 없음).
- **상태: 완료 (2026-12-11)** — 임시 파일 재개방 테스트로 행 영속성 검증.

## Phase 4. 증상 상수
- [x] `src/symptoms.ts`에 증상 5종 정의 (id, 표시 이름, 설명)
- [x] 접수 폼과 상세 페이지에서 같은 상수 사용
- 완료 기준: 증상 이름이 한 곳에서만 정의된다.
- 검증: `specs/phase-4-symptoms/validation.md`의 A·B·E·F 전체 통과 (UI 변경 없어 D 없음).
- **상태: 완료 (2026-12-11)** — 상수·타입·헬퍼 확정. 폼(Phase 5)·상세(Phase 7)에서 같은 상수를 사용한다.

## Phase 5. 환자 접수
- [x] `GET /patients/new` 접수 폼 (이름, 모델명, 증상 선택, 심각도 선택 포함)
- [x] `POST /patients` 저장 후 상세 페이지로 리다이렉트
- [x] 빈 이름/미정의 증상은 400과 오류 메시지
- 완료 기준: 접수한 환자가 DB에 저장되고 상세 페이지가 열린다.
- 검증: `specs/phase-5-patient-intake/validation.md`의 A~C·E·F 전체 통과 (상세 본문은 Phase 7에서 연결 확인).
- **상태: 완료 (2026-12-11)**

## Phase 6. 환자 목록
- [x] `GET /` 환자 목록 표시 (이름, 모델, 증상, 접수일)
- [x] 환자가 없을 때 빈 상태 안내
- [x] 각 행에서 상세 페이지로 이동
- 완료 기준: 접수한 환자가 목록에 즉시 나타난다.
- 검증: `specs/phase-6-patient-list/validation.md`의 A~C·E·F 전체 통과.
- **상태: 완료 (2026-12-11)**

## Phase 7. 환자 상세와 404
- [x] `GET /patients/:id` 상세 조회
- [x] 존재하지 않는 ID는 404 페이지
- 완료 기준: 잘못된 ID 접근 시 404가, 정상 ID는 상세가 표시된다.
- 검증: `specs/phase-7-patient-detail/validation.md`의 A~C·E·F 전체 통과.
- **상태: 완료 (2026-12-11)** — Phase 5 접수의 리다이렉트 상세 연결 확인.

## Phase 8. 처방전 기록
- [x] 상세 페이지에 처방 폼 (컨텍스트 주입 내용)
- [x] `POST /patients/:id/prescriptions` 저장
- [x] 처방 이력을 최신순으로 표시
- 완료 기준: 처방을 기록하면 새로고침 후에도 이력에 남는다.
- 검증: `specs/phase-8-prescriptions/validation.md`의 A~C·E·F 전체 통과.
- **상태: 완료 (2026-12-11)** — 임시 파일 재개방 테스트로 처방 행 영속성 검증.

## Phase 9. 오류 처리 정리
- [x] 공통 404/500 응답 템플릿
- [x] 폼 검증 실패 시 입력값 유지와 오류 표시
- 완료 기준: 비정상 입력에서도 서버가 죽지 않고 HTML 오류를 반환한다.
- 검증: `specs/phase-9-error-handling/validation.md`의 A~C·E·F 전체 통과.
- **상태: 완료 (2026-12-11)** — 500 템플릿·전역 핸들러 신규 추가, 입력 유지(Phase 5·8)는 회귀 테스트로 확인.

## Phase 10. 핵심 경로 테스트
- [x] Vitest 기반 테스트 추가
- [x] 접수 → 목록 → 상세 → 처방 → 404 순서 검증
- [x] 테스트용 임시 DB(`:memory:` 또는 임시 파일) 사용
- 완료 기준: `npm test`가 통과한다.
- 검증: `specs/phase-10-flow-tests/validation.md`의 A·B·E·F 전체 통과.
- **상태: 완료 (2026-12-11)** — 전체 흐름 시나리오(`src/flow.test.ts`)와 테스트 격리(`beforeEach`) 포함.

## Phase 11. MVP 마무리
- [x] README에 기능/스크린 흐름/실행 방법 정리
- [x] 재시작 후 데이터 유지 수동 확인
- [x] `npm run dev` 클린 실행 확인
- 완료 기준: mission.md의 성공 기준 4개를 모두 만족한다.
- 검증: `specs/phase-11-mvp/validation.md`의 A~E 전체 통과.
- **상태: 완료 (2026-12-11)** — mission 성공 기준 4개 대조 완료. 구글 로그인 실검증(D1)은 실제 Client ID 필요로 Phase 12에 보류 기록.

## Phase 12. 구글 로그인
- [x] SSOT 개정: non-goals의 로그인 금지 해제 기록, tech-stack 인증 허용 범위·환경변수 기록, mission 예외 명시
- [x] GIS ID 토큰 서버 검증 (발급자·aud·만료 확인) + HMAC 서명 세션 쿠키 발급
- [x] 전체 경로 보호 (미인증 페이지 → `/login`, API → 401 JSON), 로그아웃, 헤더의 로그인/사용자 표시
- [x] 환경변수 정책: `SESSION_SECRET` 없으면 기동 실패, `GOOGLE_CLIENT_ID` 없으면 로그인 비활성 안내
- 완료 기준: 로그인 활성화 시 미인증 접근이 막히고, 구글 로그인 후 전체 흐름을 이용할 수 있으며, 로그아웃 시 세션이 만료된다.
- 검증: `specs/phase-12-google-login/validation.md`의 A~C·E·F 전체 통과 (실제 구글 토큰 검증은 실제 Client ID로 수동 확인 필요).
- **상태: 완료 (자동 검증 범위, D1 실검증 보류) (2026-12-11)** — Phase 10·11보다 먼저 사용자 지시로 진행했다. 실제 구글 로그인은 실제 Client ID 확보 후 수동 확인이 필요하다 (validation D1). 계정 DB·다중 사용자는 계속 범위 밖이다. (단, 이 구글 방식은 Phase 14에서 이메일 로그인으로 대체됨)

## Phase 13. 구글 회원가입·계정 고도화
- [x] SSOT 개정: non-goals의 계정 DB 금지 해제 기록, tech-stack `users` 테이블 허용 범위 기록
- [x] `users` 테이블과 가입/로그인 upsert (첫 로그인 = 가입, 이후 마지막 로그인 시각 갱신)
- [x] 세션에 사용자 ID 포함 + DB 사용자 검증, 계정 페이지와 회원탈퇴
- [x] 프로필(이름·사진) 헤더 표시, `email_verified` 필수 검증
- [x] 회원가입 전용 화면(`/signup`)과 네비게이션 링크 — 로그인 화면과 같은 구글 버튼을 쓰고, 첫 로그인 시 자동 가입됨을 안내한다
- 완료 기준: 구글 첫 로그인이 계정을 등록하고, 재로그인 시 정보가 갱신되며, 탈퇴한 계정의 세션은 즉시 무효가 된다.
- 검증: `specs/phase-13-google-signup/validation.md`의 A~C·E·F 전체 통과 (실제 구글 로그인은 D1로 분리해 수동 확인)
- 상태: 완료 (자동 검증 범위, D1 실검증 보류) (2026-12-11) — 실제 구글 로그인은 실제 Client ID 확보 후 수동 확인이 필요하다 (validation D1). 인증 방식은 Phase 14에서 이메일 로그인으로 대체됨

## Phase 14. 이메일 회원가입·로그인 (구글 방식 대체)
- [x] SSOT 개정: non-goals·tech-stack·mission·glossary에 구글 방식 대체와 이메일 인증 결정 기록
- [ ] `users` 테이블에 비밀번호 해시 저장 (기존 스키마 마이그레이션 포함), 이메일 중복 가입 차단
- [ ] `/signup`·`/login` 폼과 가입/로그인 처리, 잘못된 자격 정보 거부
- [ ] 구글 로그인 코드(GIS·토큰 검증·`GOOGLE_CLIENT_ID`) 제거
- 완료 기준: 이메일로 가입하고 로그인한 뒤 전체 흐름을 이용할 수 있고, 잘못된 비밀번호는 거부되며, 구글 관련 코드가 남아 있지 않다.
- 검증: `specs/phase-14-email-login/validation.md`의 A~F 전체 통과.
- 상태: 진행 중 (2026-12-11) — 사용자 지시로 Phase 12·13의 구글 방식을 대체한다. D1(실제 구글 로그인 검증)은 이 대체로 해소된다.

## 범위 밖 (후속)
- 다중 사용자 협업·권한 관리 (이메일 회원가입·로그인 자체는 Phase 14에서 추가)
- `/clear` 처방
- 검색·필터·페이지네이션
- 증상 통계 대시보드
- 배포/도커 이미지
