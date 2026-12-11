# Phase 1 요구사항 — Hello Clinic

## 목표

Hono 서버가 Pico CSS로 스타일링된 홈 화면(`/`)과 환자 목록 API(`/api/patients`)를
제공한다. DB가 없는 단계이므로 API는 빈 목록을 반환하고, 이후 Phase에서 데이터
소스만 교체한다.

## 이번 Phase 범위 (In Scope)

1. **프로젝트 기반**
   - `package.json`: `"type": "module"`, `engines.node >= 24`
   - 스크립트: `dev`(`node --watch src/server.ts`), `start`(`node src/server.ts`),
     `typecheck`(`tsc --noEmit`)
   - `tsconfig.json`: `strict`, `noEmit`, Node 24 타입 스트리핑과 호환되는 설정
   - `.gitignore`: `node_modules/`, `data/`, `.env*`
2. **서버**
   - Hono + `@hono/node-server`
   - 포트: `process.env.PORT ?? 3000`
   - `public/` 디렉터리 정적 서빙
3. **Pico CSS**
   - `public/pico.min.css`에 로컬 파일로 저장하고 저장소에 커밋
   - CDN 링크 금지, 오프라인에서도 스타일이 적용되어야 함
4. **홈 화면 (`GET /`)**
   - 200 HTML 응답, `lang="ko"`, UTF-8
   - 공통 레이아웃 함수(`src/views/layout.ts`)를 통해 렌더링
   - 서비스 소개와 환자 목록 자리표시(빈 상태) 표시
5. **환자 목록 API (`GET /api/patients`)**
   - 200 JSON, 빈 배열 반환
6. **문서**
   - README에 실행 방법(`npm install`, `npm run dev`) 추가
   - roadmap의 Phase 1/2 항목을 이번 범위에 맞게 갱신

## 화면 명세 — `GET /`

| 항목 | 내용 |
| --- | --- |
| 상태 코드 | 200 |
| Content-Type | `text/html; charset=UTF-8` |
| `<title>` | `Agent Clinic` |
| 헤더 | `Agent Clinic` (h1) + 한 줄 소개 |
| 본문 | 서비스 설명 짧은 문단 |
| 환자 목록 섹션 | 제목 `환자 목록`, 빈 상태 문구 `아직 등록된 환자가 없습니다.` |
| 스타일 | `<link rel="stylesheet" href="/pico.min.css">` |
| 네비게이션 | 이번 Phase에서는 넣지 않음 (Phase 2) |

- Pico CSS의 시맨틱 기본 스타일을 사용한다. 별도 CSS 프레임워크·인라인 스타일은
  추가하지 않는다.
- 사용자 입력을 출력하지 않으므로 이번 Phase에서는 이스케이프 처리가 필요한
  동적 값이 없다. (접수 폼이 생기는 Phase 5에서 도입)

## API 명세 — `GET /api/patients`

**요청**

```
GET /api/patients
```

**응답 (200)**

```json
{
  "success": true,
  "data": {
    "patients": []
  }
}
```

| 항목 | 내용 |
| --- | --- |
| 상태 코드 | 200 |
| Content-Type | `application/json` |
| 데이터 소스 | 아직 없음 — 빈 배열 상수 (Phase 3에서 DB 조회로 교체) |
| 인증 | 없음 |
| 오류 응답 | 이번 Phase에서는 정의하지 않음 |

- 응답 최상위는 `{ success, data }` 래퍼를 사용한다. 이후 API도 같은 형식을 따른다.
- 환자 객체의 필드는 Phase 3에서 확정한다. 이번 Phase에서는 배열만 보장한다.

## 비기능 요구사항

- TypeScript `strict` 모드에서 타입 에러 0건.
- Node 24 이상에서 추가 트랜스파일러 없이 실행 (`tsx` 의존성 없음).
  - 상대 임포트는 `.ts` 확장자를 명시한다.
  - `enum`, `namespace`, 파라미터 프로퍼티 등 타입 스트리핑이 지우지 못하는 문법은
    사용하지 않는다.
- 외부 DB 서버, CDN, 프론트엔드 프레임워크(React/Next/Vue/Svelte)를 사용하지 않는다.
- HTML은 문자열 템플릿 함수로만 생성한다(JSX 금지).

## 제외 범위 (Out of Scope)

- SQLite 연결과 `patients`/`prescriptions` 테이블 (Phase 3)
- 실제 환자 데이터, 접수 폼·저장 (Phase 5)
- 증상 상수 (Phase 4)
- 환자 목록의 실제 데이터 표시 (Phase 6)
- 상세 페이지와 ID 404 (Phase 7)
- 처방전 기록 (Phase 8)
- 네비게이션, 공통 404/500 HTML (Phase 2, 9)
- 자동화 테스트 (Phase 10), 배포, 인증, `/clear` 처방

## 수용 기준

1. **Given** 서버가 실행 중일 때, **When** `GET /`를 요청하면, **Then** 200 HTML과
   서비스 소개·빈 환자 목록 안내가 포함되고 Pico CSS가 연결되어 있다.
2. **Given** 서버가 실행 중일 때, **When** `GET /pico.min.css`를 요청하면,
   **Then** 200과 CSS Content-Type으로 로컬 파일이 응답된다.
3. **Given** 서버가 실행 중일 때, **When** `GET /api/patients`를 요청하면,
   **Then** 200과 `{"success":true,"data":{"patients":[]}}`가 반환된다.
4. **Given** 저장소를 새로 받았을 때, **When** `npm install && npm run typecheck`를
   실행하면, **Then** 타입 에러 0건으로 종료된다.
5. **Given** 서버를 재시작했을 때, **When** `GET /api/patients`를 다시 요청하면,
   **Then** 동일한 응답이 반환된다(이번 Phase는 무상태).
