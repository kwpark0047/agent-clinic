# Phase 11 구현 계획 — MVP 마무리

## Step 1. README 갱신

- [ ] `README.md`를 전면 갱신한다: 기능, 스크린 흐름, 실행 방법(환경변수),
  경로 표, 개발 명령, 데이터, 문서 링크.

**검증**

```sh
grep -E "^## " README.md
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/
```

**완료 조건:** README의 모든 경로·명령이 실제 코드와 일치한다.

## Step 2. 재시작 후 데이터 유지 확인 (임시 서버)

- [ ] 임시 디렉터리에 앱을 복사(`node_modules` 링크)해 서버를 실행하고,
  환자 접수 + 처방 기록 후 종료·재기동해 유지를 확인한다.

**검증**
`validation.md`의 B 그룹 명령을 실행한다.

**완료 조건:** 재기동 후 목록·상세·처방 이력이 유지된다.

## Step 3. 개발 서버 클린 실행 확인과 문서 마무리

- [ ] `npm run dev` 개발 서버(3100)의 홈·API 응답을 확인한다.
- [ ] validation 실행 결과를 기록하고 roadmap Phase 11을 완료로 표시한다.

**검증**

```sh
npm run typecheck
npm test
```

**완료 조건:** 타입 에러 0건, 전체 테스트 통과, mission 기준 대조 완료.

## 작업 순서 요약

Step 1 → Step 2 → Step 3 (순차)

## 진행 상태

- [ ] Step 1. README 갱신
- [ ] Step 2. 재시작 후 데이터 유지 확인 (임시 서버)
- [ ] Step 3. 개발 서버 클린 실행 확인과 문서 마무리
