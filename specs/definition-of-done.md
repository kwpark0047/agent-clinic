# Definition of Done — 완료 조건

Agent Clinic에서 "완료"는 코드를 작성한 상태가 아니라 **검증 가능한 증거가 남은
상태**를 뜻한다. 완료 기준은 아래 네 층위로 나뉜다.

## 1. 네 층위

| 층위 | 문서 | 질문 | 예시 |
| --- | --- | --- | --- |
| **MVP 성공 기준** | [mission.md](mission.md) | "이 제품이 쓸모 있는가?" | 접수·목록·상세·처방 이력 + 재시작 후 유지 |
| **Phase 완료 기준** | [roadmap.md](roadmap.md) | "이 단계의 결과가 보이는가?" | `/` 200 + Pico 스타일, API 200 JSON |
| **수용 기준** | [phase-1-hello-clinic/requirements.md](phase-1-hello-clinic/requirements.md) | "요구사항을 만족하는가?" | Given/When/Then 시나리오 |
| **DoD 체크리스트** | [phase-1-hello-clinic/validation.md](phase-1-hello-clinic/validation.md) | "기계적으로 확인했는가?" | `typecheck` 0건, curl 응답 일치 |

roadmap의 한 줄 기준이 requirements의 시나리오로, 다시 validation의 실행 명령으로
구체화된다. 각 Phase 문서는 해당 Phase의 수용 기준과 DoD를 담당한다.

## 2. 판정 규칙

- **실행 후에만 체크한다.** 문서에 체크박스가 있다고 체크하지 않는다.
- **코드 작성 ≠ 완료.** 타입 검사와 실제 HTTP 응답이 확인되어야 완료다.
- **확인하지 못한 항목은 숨기지 않고 미해결로 보고한다.** "아마 될 것"은 완료가 아니다.
- **기준 미달이면 다음 Phase로 넘어가지 않는다.** 다음 단계의 전제가 무너지기 때문이다.
- **문서와 구현이 다르면 둘 중 하나를 반드시 맞춘다.**
- **커밋은 검증을 통과한 하나의 단위로 묶는다.**

## 3. Phase별 완료의 증거

| Phase | 완료의 증거 |
| --- | --- |
| 0 | `git status`에 불필요한 파일 없음 |
| 1 | `/`, `/pico.min.css`, `/api/patients` 200 + typecheck 0건 |
| 2 | 모든 페이지가 같은 레이아웃, 없는 경로는 404 HTML |
| 3 | 재시작 후 `data/clinic.db`와 테이블 유지 |
| 4 | 증상 이름이 `src/symptoms.ts` 한 곳에만 존재 |
| 5 | 접수 → DB 저장 → 상세 페이지 열림 |
| 6 | 접수한 환자가 목록에 즉시 표시 |
| 7 | 정상 ID는 상세, 없는 ID는 404 |
| 8 | 처방 기록 후 새로고침해도 이력 유지 |
| 9 | 비정상 입력에도 서버 생존 + HTML 오류 |
| 10 | `npm test` 통과 |
| 11 | mission.md 성공 기준 4개 모두 충족 |

## 4. Phase 1 완료 선언

아래 문장을 말할 수 있어야 Phase 1이 완료다.

> Node 24 이상에서 `npm run typecheck`가 에러 0건으로 끝나고, `npm run dev`로
> 기동한 서버가 `/`(Pico가 적용된 HTML), `/pico.min.css`(CSS),
> `/api/patients`(빈 목록 JSON)를 모두 200으로 응답하며, 서버를 재시작해도 같은
> 응답을 반환한다. 이 항목을 직접 실행해 확인했다.

## 5. 검증 실행 순서

```sh
npm run typecheck
npm run dev                 # 별도 터미널 또는 백그라운드
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" http://localhost:3000/pico.min.css
curl -s http://localhost:3000/api/patients
```

서버를 재시작한 뒤 API 응답이 같은지 다시 확인하고, 마지막으로 브라우저에서
스타일과 콘솔 오류를 확인한다. 전체 체크리스트는
[phase-1-hello-clinic/validation.md](phase-1-hello-clinic/validation.md)를 따른다.
