# Agent Clinic

할루시네이션, 컨텍스트 부패(Context Rot), 기억 상실에 시달리는 AI 에이전트들을 위한 건강검진 & 처방전 관리 웹 앱.

AI 에이전트의 이상 동작을 **환자 접수 → 목록 → 상세 → 처방(컨텍스트 주입) 이력**으로 기록하는 로컬 웹 앱이다. 데이터는 로컬 SQLite 파일(`data/clinic.db`)에 저장되어 서버를 재시작해도 유지된다.

## 기능

- **환자 접수** — 이름, 모델명, 증상 5종(할루시네이션, 컨텍스트 부패, 기억 상실, 지시 무시, 톤 불일치), 심각도(심각/높음/보통/낮음)를 입력해 등록
- **환자 목록** — 홈 화면에 접수된 환자 전체를 이름·모델·증상·심각도·접수일과 함께 표시하고 상세 페이지로 이동
- **환자 상세** — 모델명, 증상과 그 설명, 심각도, 접수일 표시
- **처방 기록** — 상세 페이지에서 컨텍스트 주입 내용을 기록하고 최신순 이력으로 확인 (추가 전용, 수정·삭제 없음)
- **환자 목록 API** — `GET /api/patients` (심각도 필터 지원)
- **이메일 로그인** — `SESSION_SECRET` 설정 시 전체 화면을 로그인으로 보호. 미설정 시 기존 로컬 모드로 동작

## 스크린 흐름

```text
환자 접수(/patients/new) → 저장 후 상세 페이지로 이동
→ 홈 목록(/)에서 접수 환자 확인 → 상세(/patients/:id)에서 증상 확인
→ 처방 기록 → 새로고침·서버 재시작 후에도 이력 유지
```

## 요구 사항

- Node.js **24 LTS 이상**
- npm

## 실행 방법

```sh
npm install
SESSION_SECRET='충분히 긴 비밀값' npm run dev
```

기본 주소는 <http://localhost:3000> 이다. 포트를 바꾸려면 `PORT`를 함께 지정한다.

```sh
PORT=3100 SESSION_SECRET='충분히 긴 비밀값' npm run dev
```

## 환경변수

앱은 `.env` 파일이 있으면 자동으로 읽으므로(`--env-file-if-exists`), `.env.example`을 복사해 값을 채운 뒤 `npm run dev`를 재실행하면 된다. `.env`가 없어도 셸 환경변수로 직접 지정해 실행할 수 있다.

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `SESSION_SECRET` | 예 (서버 기동 시) | 세션 쿠키 서명 키. 없으면 서버가 기동에 실패하고 명시 오류를 출력한다. |
| `PORT` | 아니오 | 기본값 3000. |

이메일 회원가입(`POST /auth/signup`)과 로그인(`POST /auth/login`)만으로 계정이 동작하므로, 서버 기동 시 `SESSION_SECRET`만 있으면 된다:

```sh
SESSION_SECRET='충분히 긴 비밀값' npm run dev
```

## 확인할 수 있는 것 (경로)

| 경로 | 설명 |
| --- | --- |
| `GET /` | 환자 목록 홈 (빈 상태 안내 포함) |
| `GET /patients/new` | 환자 접수 폼 |
| `POST /patients` | 접수 저장 후 상세 페이지로 이동 (잘못된 입력은 400과 오류 표시) |
| `GET /patients/:id` | 환자 상세와 처방 이력 |
| `POST /patients/:id/prescriptions` | 처방 기록 (컨텍스트 주입 내용) |
| `GET /api/patients` | 환자 목록 JSON. `?severity=critical\|high\|medium\|low` 필터 지원 |
| `GET /login` | 이메일 로그인 폼 |
| `GET /signup` | 이메일 회원가입 폼 |
| `POST /auth/signup` | 회원가입 후 계정 페이지로 이동 (잘못된 입력은 400과 오류 표시) |
| `POST /auth/login` | 로그인 후 홈으로 이동 (틀린 자격은 401과 일반 오류 표시) |
| `POST /auth/logout` | 로그아웃 |
| `GET /pico.min.css`, `GET /style.css` | 로컬 정적 자산 (CDN 미사용) |

```sh
curl -s http://localhost:3000/api/patients
curl -s "http://localhost:3000/api/patients?severity=critical"
```

## 데이터

- 데이터 파일은 `data/clinic.db` (`node:sqlite`, `.gitignore` 대상)이다.
- 서버를 재시작해도 접수·처방 기록이 유지된다. 파일을 삭제하면 새 빈 DB로 시작한다.

## 개발 명령

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 파일 변경 시 자동 재시작 (`node --watch`) |
| `npm run start` | 감시 없이 실행 |
| `npm run typecheck` | TypeScript 타입 검사 (에러 0건 유지) |
| `npm test` | Vitest 테스트 실행 (API·핵심 흐름 시나리오 포함) |

## 문서

- [specs/mission.md](specs/mission.md) — 목적과 MVP 성공 기준
- [specs/tech-stack.md](specs/tech-stack.md) — 허용/금지 기술과 사용 규칙
- [specs/roadmap.md](specs/roadmap.md) — Phase별 계획과 진행 상태
- [specs/glossary.md](specs/glossary.md) — 핵심 도메인 용어
- [specs/non-goals.md](specs/non-goals.md) — 하지 않는 것
- [specs/definition-of-done.md](specs/definition-of-done.md) — 완료 조건
- Phase별 명세와 검증 기록은 `specs/phase-*/` 아래에 있다 (예: [specs/phase-11-mvp/](specs/phase-11-mvp/))
