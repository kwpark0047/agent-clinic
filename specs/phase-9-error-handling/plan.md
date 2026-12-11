# Phase 9 구현 계획 — 오류 처리 정리

각 Step은 독립적으로 검증 가능하게 쓰고, 앞 Step이 끝나야 다음 Step으로 간다.

## Step 1. 500 오류 템플릿

- [ ] `src/views/server-error.ts`에 `serverErrorPage()`를 만든다.
  공통 `layout()` 사용, title `500 | Agent Clinic`, 안내 문구와 홈 링크만 포함한다.

**검증**

```sh
npm run typecheck
```

**완료 조건:** 타입 에러 없이 `serverErrorPage`를 import할 수 있다.

## Step 2. 전역 오류 핸들러와 PORT 방어

- [ ] `src/app.ts`에 `app.onError(...)`를 등록한다.
  `console.error(err)` 후 `c.html(serverErrorPage(), 500)`을 반환한다.
- [ ] `src/server.ts`에서 `PORT` 파싱 결과를 검증한다.
  정수가 아니거나 0~65535를 벗어나면 3000으로 대체한다.

**검증**

```sh
npm run typecheck
npm test
```

**완료 조건:** 기존 테스트가 그대로 통과하고, Step 3의 500 테스트가
이 핸들러 경로를 탄다.

## Step 3. 오류 처리 테스트

- [ ] `src/error-handling.test.ts`를 만든다.
  - 닫힌 DB(`db.close()` 후 `createApp(db)`)로 `GET /`가 500 HTML 템플릿을
    반환하는지 검증한다.
  - 잘못된 요청 연속 전송 후 정상 요청 200 (서버 생존) 검증한다:
    빈 본문 `POST /patients` → 400, `text/plain` 본문 `POST /patients` → 400,
    없는 환자 처방 등록 → 404, 이후 `GET /`와 `GET /api/patients` → 200.
  - 접수 폼 400 응답에 입력값 유지(`value=`)를 검증한다.

**검증**

```sh
npm test
npm run typecheck
```

**완료 조건:** 전체 테스트가 통과한다.

## Step 4. 수동 검증과 문서 마감

- [ ] 개발 서버(3100)에서 404 경로와 잘못된 POST가 HTML 오류를 반환하고
  서버가 계속 응답하는지 curl로 확인한다.
- [ ] `PORT=abc` 기동 시 NaN이 아닌 3000 대체를 확인한다.
- [ ] `validation.md` 실행 결과를 기록하고 `specs/roadmap.md` Phase 9를 체크한다.

**검증**

```sh
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/no-such-page
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:3100/patients
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
```

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4. 순차 진행한다. (같은 파일 `src/app.ts`를
Step 2와 Step 3 테스트가 함께 건드리므로 병렬로 하지 않는다.)

## 진행 상태

- [ ] Step 1. 500 오류 템플릿
- [ ] Step 2. 전역 오류 핸들러와 PORT 방어
- [ ] Step 3. 오류 처리 테스트
- [ ] Step 4. 수동 검증과 문서 마감
