# Tech Stack

## 허용 스택

| 구분 | 선택 | 비고 |
|---|---|---|
| 언어 | TypeScript | `strict` 모드 |
| 런타임 | Node.js 24 LTS 이상 | `engines`에 명시 |
| 웹 서버 | Hono + `@hono/node-server` | 라우팅, 폼 처리, HTML 응답 |
| HTML | 문자열 템플릿 함수 | JSX/뷰 엔진 사용 안 함 |
| 스타일 | Pico CSS | 로컬 번들(`public/`), CDN 미사용 |
| 데이터 저장 | `node:sqlite` (`DatabaseSync`) | 외부 DB 서버 없음 |
| 테스트 | `node:test` + `node:assert` | 핵심 경로만 |
| 개발 실행 | `node --watch` (필요 시 `tsx`만 허용) | 빌드 단계 없음 |

## 허용 원칙

- 서버는 단일 프로세스로 실행되고, 정적 파일은 `public/`에서 직접 서빙한다.
- 데이터베이스 파일은 `data/clinic.db`에 두고 `.gitignore`에 포함한다.
- 증상 목록은 코드 내 상수로 정의한다. (할루시네이션, 컨텍스트 부패, 기억 상실, 지시 무시, 톤 불일치)
- 처방 종류는 **컨텍스트 주입**만 MVP에 포함한다. `/clear` 처방은 범위 밖이다.
- 인증/로그인은 없으며, 로컬 단일 사용자를 가정한다.
- 비밀값, 개인정보, 외부 API 키를 저장하거나 요구하지 않는다.

## 금지 기술

| 금지 | 이유 |
|---|---|
| React, Next.js, Vue, Svelte, Angular | 과한 프론트엔드 프레임워크. 서버 렌더링 HTML로 충분 |
| Prisma, Drizzle, TypeORM 등 ORM | SQLite 내장 API로 충분한 규모 |
| Tailwind, CSS-in-JS, Vite/Webpack 등 별도 번들러 | 빌드 단계 없는 구성을 유지 |
| PostgreSQL, MySQL, MongoDB 등 외부 DB 서버 | "외부 DB 없이 즉시 실행" 요구사항 위반 |
| 인증/세션 라이브러리 (NextAuth, Lucia 등) | 인증은 MVP 범위 밖 |
| 클라이언트 상태관리/데이터 패칭 라이브러리 (Redux, SWR, TanStack Query) | 필요한 상호작용은 폼 전송으로 충분 |
| CDN 의존 스타일/스크립트 | 오프라인 실행 보장 |

## 실행 명령 (예정)

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # 핵심 경로 테스트
```

## 디렉터리 구조 (예정)

```text
agent-clinic/
├── src/
│   ├── server.ts        # Hono 앱 실행 진입점
│   ├── routes/          # 페이지/폼 라우트
│   ├── db.ts            # node:sqlite 초기화 및 쿼리
│   ├── symptoms.ts      # 증상 상수
│   └── views/           # 문자열 템플릿 렌더러
├── public/
│   └── pico.min.css
├── data/                # clinic.db (gitignore)
├── specs/
└── package.json
```
