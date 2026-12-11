# Phase 2 구현 계획 — 레이아웃 확장과 404

각 Step은 독립적으로 검증 가능하게 쓰고, 앞 Step이 끝나야 다음 Step으로 간다.
`src/views/layout.ts`와 `src/app.ts`를 건드리는 Step은 순차로 진행한다.

## Step 1. 공통 레이아웃에 푸터 추가

- [ ] `src/views/layout.ts`의 `layout()`에 푸터를 추가한다.
  - 푸터 문구: `Agent Clinic — AI 에이전트를 위한 진료 기록장`
  - 타이틀 규약(기본값 `Agent Clinic`, 페이지별 `{페이지명} | Agent Clinic`)을
    코드 주석이 아닌 기존 호출부 규약으로 유지한다. 홈 호출부(`home.ts`)는
    기존 `title: "Agent Clinic"` 그대로 둔다.

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건. 서버 기동 시 홈 HTML에 푸터 문구가 포함된다.

## Step 2. 404 뷰 작성

- [ ] `src/views/not-found.ts`에 `notFoundPage()`를 만든다.
  - `layout({ title: "404 | Agent Clinic", body })`로 렌더링한다.
  - 본문: 제목 `404`, 문구 `페이지를 찾을 수 없습니다.`,
    홈 링크 `<a href="/">홈으로 돌아가기</a>`

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 0건. (이 Step 단독으로는 라우트에 연결하지 않는다 — Step 3에서 연결)

## Step 3. 404 핸들러 등록

- [ ] `src/app.ts`에 `app.notFound(...)`를 등록해 없는 경로에
  `c.html(notFoundPage(), 404)`를 반환하게 한다.
  - `/api/*`의 없는 경로도 같은 HTML 404를 반환한다 (결정 사항).

**검증**

```sh
npm run typecheck
npm run dev   # 별도 터미널 또는 백그라운드
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3000/no-such-page
curl -s http://localhost:3000/no-such-page | grep -E "404 \| Agent Clinic|페이지를 찾을 수 없습니다|홈으로 돌아가기"
```

**완료 조건:** `404 text/html; charset=UTF-8` 출력과 세 패턴 확인.

## Step 4. Vitest 테스트 추가

- [ ] `src/app.test.ts`에 추가한다.
  - 홈(`GET /`) 본문에 푸터 문구가 포함된다.
  - 없는 경로(`GET /no-such-page`)가 404 + HTML + 타이틀·문구·홈 링크·푸터를 반환한다.
  - 없는 API 경로(`GET /api/unknown`)도 404 HTML을 반환한다.

**검증**

```sh
npm test
```

**완료 조건:** 전체 테스트 통과, exit code 0.

## Step 5. 검증 실행과 완료 기록

- [ ] `validation.md`의 A~F를 실제로 실행하고 결과를 기록한다.
- [ ] 브라우저 수동 확인(D)은 사용자가 확인한 뒤에 체크한다.
- [ ] 통과하면 `specs/roadmap.md` Phase 2를 완료로 표시한다.

**검증**

```sh
npm run typecheck && npm test
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/no-such-page
```

**완료 조건:** validation 필수 항목 통과. 확인하지 못한 항목은 미해결로 남긴다.

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4 → Step 5 (전부 순차)

- Step 1과 Step 2는 서로 다른 파일을 건드리지만, 둘 다 레이아웃 규약에 닿으므로
  의미를 맞추기 위해 순차로 진행한다.
- Step 3은 Step 2의 `notFoundPage()`를 import하므로 Step 2 이후여야 한다.

## 진행 상태

- [x] Step 1. 공통 레이아웃에 푸터 추가
- [x] Step 2. 404 뷰 작성
- [x] Step 3. 404 핸들러 등록
- [x] Step 4. Vitest 테스트 추가
- [ ] Step 5. 검증 실행과 완료 기록 (기계 검증 통과, 브라우저 확인 D 대기)
