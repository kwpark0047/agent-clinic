# Agent Clinic

할루시네이션, 컨텍스트 부패(Context Rot), 기억 상실에 시달리는 AI 에이전트들을 위한 건강검진 & 처방전 관리 웹 앱.

## 핵심 요구사항 메모
- TypeScript + Hono 기반의 가벼운 풀스택 웹 서버
- 에이전트 환자 목록 및 증상(할루시네이션, 컨텍스트 부패 등) 조회
- 새로운 에이전트 접수 및 처방전(컨텍스트 주입, /clear 처방 등) 기록
- 외부 DB 서버 없이 로컬 환경에서 즉시 실행 가능할 것

## 요구 사항

- Node.js **24 LTS 이상**
- npm

## 실행 방법

```sh
npm install
npm run dev
```

기본 주소는 <http://localhost:3000> 이다. 포트를 바꾸려면 `PORT`를 지정한다.

```sh
PORT=3100 npm run dev
```

## 확인할 수 있는 것 (Phase 1)

| 경로 | 설명 |
| --- | --- |
| `GET /` | Pico CSS가 적용된 홈 화면과 빈 환자 목록 |
| `GET /pico.min.css` | 로컬 Pico CSS (CDN 미사용) |
| `GET /api/patients` | `{"success":true,"data":{"patients":[]}}` |

```sh
curl -s http://localhost:3000/api/patients
```

## 개발 명령

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 파일 변경 시 자동 재시작 (`node --watch`) |
| `npm run start` | 감시 없이 실행 |
| `npm run typecheck` | TypeScript 타입 검사 (에러 0건 유지) |
| `npm test` | Vitest API 단위 테스트 실행 |

## 문서

- [specs/mission.md](specs/mission.md) — 목적과 MVP 성공 기준
- [specs/tech-stack.md](specs/tech-stack.md) — 허용/금지 기술과 사용 규칙
- [specs/roadmap.md](specs/roadmap.md) — Phase별 계획
- [specs/glossary.md](specs/glossary.md) — 핵심 도메인 용어
- [specs/non-goals.md](specs/non-goals.md) — 하지 않는 것
- [specs/definition-of-done.md](specs/definition-of-done.md) — 완료 조건
- [specs/phase-1-hello-clinic/](specs/phase-1-hello-clinic/) — Phase 1 명세와 검증
