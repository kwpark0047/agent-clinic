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
| 테스트 | Vitest | 모든 API 엔드포인트 단위 테스트 |
| 인증 | 이메일·비밀번호 회원가입/로그인 (scrypt 해시) + HMAC 서명 쿠키 세션 + `users` 테이블 | Phase 14. 인증 라이브러리 없음. 구글 방식(Phase 12·13)은 대체됨 |
| 개발 실행 | `node --watch` (필요 시 `tsx`만 허용) | 빌드 단계 없음 |

## 허용 원칙

- 서버는 단일 프로세스로 실행되고, 정적 파일은 `public/`에서 직접 서빙한다.
- 데이터베이스 파일은 `data/clinic.db`에 두고 `.gitignore`에 포함한다.
- 증상 목록은 코드 내 상수로 정의한다. (할루시네이션, 컨텍스트 부패, 기억 상실, 지시 무시, 톤 불일치)
- 처방 종류는 **컨텍스트 주입**만 MVP에 포함한다. `/clear` 처방은 범위 밖이다.
- 로컬 단일 사용자를 가정하되, Phase 14부터 이메일 계정 세션으로 화면 전체를 보호하고 가입 시 `users` 테이블에 계정을 등록한다. 권한 관리는 두지 않는다.
- 비밀값, 개인정보, 외부 API 키를 저장하거나 요구하지 않는다.

## 스택별 채택 이유와 사용 규칙

### TypeScript (strict)

- **이유:** DB 행, 폼 입력, API 응답의 형태를 컴파일 타임에 고정한다.
- **규칙:**
  - `strict: true`, `noEmit`, `allowImportingTsExtensions`, `verbatimModuleSyntax`,
    `erasableSyntaxOnly`를 사용한다.
  - 상대 임포트는 `.ts` 확장자를 명시한다. (`import { app } from "./app.ts"`)
  - `enum`, `namespace`, 파라미터 프로퍼티 등 타입 스트리핑이 지우지 못하는 문법은
    쓰지 않는다.
  - `any`로 느슨하게 풀지 않고, 필요하면 `unknown` + 타입 좁히기를 사용한다.

### Node.js 24 LTS 이상

- **이유:** DB 드라이버(`node:sqlite`)와 TypeScript 실행(타입 스트리핑)을 내장
  기능으로 해결한다.
- **규칙:** `package.json`의 `engines.node`에 `>=24`를 명시한다. 24 미만에서는
  실행하지 않는다.
- **참고:** `node:sqlite`는 Node 24에서도 experimental이라 실행 시 경고가 출력될 수
  있다. 동작에는 문제가 없으며, 경고를 없애기 위해 외부 드라이버를 추가하지 않는다.

### Hono + `@hono/node-server`

- **이유:** 작은 번들, 단순한 라우팅, HTML/JSON 응답 API를 한 곳에서 제공한다.
- **규칙:**
  - HTML은 `c.html(...)`, JSON은 `c.json(...)`으로 응답한다.
  - 정적 파일은 `serveStatic({ root: "./public" })`로 서빙한다.
  - 라우트는 `src/routes/`로 분리하고 `app.route()`로 마운트한다.
  - Node 기동은 `serve({ fetch: app.fetch, port })`를 사용한다.
  - Hono는 **서버에서만** 사용한다. 클라이언트 번들은 만들지 않는다.

### 문자열 템플릿 함수

- **이유:** JSX·뷰 엔진·빌드 단계 없이 HTML을 만들 수 있다.
- **규칙:**
  - `src/views/`의 함수 하나가 HTML 문자열 하나를 반환한다.
  - 레이아웃은 `layout({ title, body })` 형태로 한 곳에서 관리한다.
  - 사용자 입력을 HTML에 넣을 때는 반드시 이스케이프 헬퍼를 거친다. (Phase 5부터)
  - 템플릿 안에 비즈니스 로직을 넣지 않는다. 데이터 가공은 라우트/DB 계층에서 한다.

### Pico CSS (로컬 번들)

- **이유:** 클래스 없이 시맨틱 태그만으로 읽기 좋은 화면을 만들 수 있다.
- **규칙:**
  - `public/pico.min.css`에 파일을 커밋하고 `/pico.min.css`로 서빙한다.
  - CDN, `@import`, 외부 폰트를 쓰지 않는다. (오프라인 실행 보장)
  - 커스텀 CSS는 정말 필요할 때만 최소한으로 추가한다.
  - Pico의 기본 시맨틱 스타일을 우선 사용하고, `class` 남용을 피한다.

### `node:sqlite` (`DatabaseSync`)

- **이유:** 파일 하나로 끝나는 로컬 DB. 별도 서버·ORM·마이그레이션 도구가 필요 없다.
- **규칙:**
  - DB 파일은 `data/clinic.db`, `.gitignore` 대상이다.
  - 시작 시 `CREATE TABLE IF NOT EXISTS`로 스키마를 보장한다.
  - 쿼리는 `db.prepare(...).run/get/all`로 직접 작성한다.
  - 다중 쓰기는 `BEGIN`/`COMMIT`으로 묶는다.
  - SQL에 사용자 입력을 문자열로 이어 붙이지 않고, 반드시 바인딩 파라미터(`?`)를
    사용한다.
- **결정 기록:** 2026-12-11 research 검토([sqlite-migration.md](research/sqlite-migration.md))를
  거쳐 `node:sqlite` 채택을 확정했다. `better-sqlite3`는 `node:sqlite`의 제약이
  Phase 요구사항을 구체적으로 막을 때만 재검토하며, 외부 드라이버를 추가하려면
  이 문서에 승인 기록을 먼저 남긴다.

### Vitest

- **이유:** TypeScript 테스트를 별도 트랜스파일 설정 없이 실행하고, API 응답 계약을
  빠르게 검증한다.
- **규칙:**
  - **모든 API 엔드포인트는 Vitest 단위 테스트로 검증한다.**
  - 테스트는 `src/**/*.test.ts`에 두고 `npm test`(`vitest run`)로 실행한다.
  - Hono 앱은 서버를 띄우지 않고 `app.request()`로 호출한다.
  - UI 세부 묘사는 테스트하지 않는다.
  - 테스트는 `:memory:` 또는 임시 DB 파일을 사용해 `data/clinic.db`를 건드리지
    않는다.
  - Vitest는 개발 의존성으로만 추가하며, 빌드/번들링에는 사용하지 않는다.

### `node --watch`

- **이유:** 빌드 단계와 개발 서버 프레임워크 없이 파일 변경 시 재시작한다.
- **규칙:** `dev` 스크립트는 `node --watch src/server.ts`를 사용한다. `tsx`는 정말
  필요한 경우에만 허용되는 예외다.

## 의존성 최소화 원칙

- 런타임 의존성은 `hono`, `@hono/node-server` 두 개를 유지한다.
- 개발 의존성은 `typescript`, `@types/node`, `vitest`로 제한한다.
- 새 의존성을 추가하려면 먼저 이 문서에 허용 여부와 이유를 기록하고 사용자 승인을
  받는다.
- "편해서" 추가하는 라이브러리(ORM, UI 프레임워크, 상태관리, 번들러)는 추가하지
  않는다. Node 내장 기능으로 대체할 수 있는지 먼저 확인한다.

## 금지 기술

| 금지 | 이유 |
|---|---|
| React, Next.js, Vue, Svelte, Angular | 과한 프론트엔드 프레임워크. 서버 렌더링 HTML로 충분 |
| Prisma, Drizzle, TypeORM 등 ORM | SQLite 내장 API로 충분한 규모 |
| Tailwind, CSS-in-JS, Vite/Webpack 등 별도 번들러 | 빌드 단계 없는 구성을 유지 (Vitest의 테스트 러너 사용은 예외) |
| PostgreSQL, MySQL, MongoDB 등 외부 DB 서버 | "외부 DB 없이 즉시 실행" 요구사항 위반 |
| 인증/세션 라이브러리 (NextAuth, Lucia 등) | 외부 인증 프레임워크 금지. 이메일 비밀번호 해시(scrypt)와 HMAC 서명 쿠키만 허용한다 (Phase 14 결정) |
| 클라이언트 상태관리/데이터 패칭 라이브러리 (Redux, SWR, TanStack Query) | 필요한 상호작용은 폼 전송으로 충분 |
| CDN 의존 스타일/스크립트 | 오프라인 실행 보장 |

### 환경변수

| 이름 | 필수 여부 | 설명 |
| --- | --- | --- |
| `SESSION_SECRET` | 서버 기동 시 필수 | 세션 쿠키 HMAC 서명 키. 없으면 서버가 명시 오류로 기동 실패한다. |

- **결정 기록 (2026-12-11, Phase 12):** 구글 로그인을 사용자 승인으로 추가했다.
  인증 라이브러리는 추가하지 않고 Google Identity Services ID 토큰을 서버가
  검증한 뒤 `node:crypto` HMAC 서명 쿠키 세션을 발급한다. GIS 클라이언트
  스크립트(`accounts.google.com/gsi/client`)는 로그인 페이지에서만 외부 로드를
  허용하는 예외로 둔다. 그 외 화면은 기존대로 CDN 없이 오프라인 동작한다.
  계정 DB는 만들지 않으며, 세션은 무상태(서명 쿠키)로 유지한다. (Phase 13에서 개정)

- **결정 기록 (2026-12-11, Phase 13):** 구글 회원가입·계정 고도화를 사용자 승인으로
  추가했다. 첫 구글 로그인 시 `users` 테이블(구글 식별자·이메일·이름·사진·가입일·
  마지막 로그인)을 자동 등록하고, 세션 쿠키에 사용자 ID를 포함해 매 요청 DB 사용자를
  검증한다. `email_verified`가 아닌 토큰은 거부한다. 프로필 사진은 구글 호스팅
  이미지를 헤더에서만 로드하는 예외를 허용한다. 환자 데이터는 계정과 분리한다.

- **결정 기록 (2026-12-11, Phase 14):** 사용자 지시로 구글 로그인·회원가입(Phase 12·13)을
  삭제하고 이메일·비밀번호 회원가입·로그인으로 대체했다. 비밀번호는 `node:crypto`
  scrypt로 해시해 솔트와 함께 `users` 테이블에 저장하며, 외부 인증 서비스와
  `GOOGLE_CLIENT_ID`는 사용하지 않는다. 실제 구글 계정으로 등록된 사용자는 없으므로
  (로그인이 활성화된 적이 없다) 기존 `users` 행은 비밀번호가 없는 휴면 행으로 남는다.

## 실행 명령 (예정)

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # Vitest API 단위 테스트
npm run typecheck
```

## 디렉터리 구조 (예정)

```text
agent-clinic/
├── src/
│   ├── app.ts           # Hono 앱 구성 (테스트에서 import)
│   ├── app.test.ts      # API 단위 테스트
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
