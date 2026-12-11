# Roadmap

아주 작은 단위로 나눈다. 각 Phase는 **하나의 확인 가능한 결과**를 남기고,
완료 기준을 만족한 뒤 다음 Phase로 넘어간다.

## Phase 0. 저장소 기본 정리
- [ ] `.gitignore`에 `node_modules/`, `data/`, `.env*` 추가
- [ ] `README.md`에 실행 방법 추가
- 완료 기준: `git status`에 불필요한 파일이 보이지 않는다.

## Phase 1. Hello Clinic (Pico CSS + 환자 API)
- [ ] `package.json` 생성 (`type: module`, `engines.node >= 24`)
- [ ] Hono + `@hono/node-server` 설치
- [ ] `public/pico.min.css` 로컬 저장 및 정적 서빙
- [ ] 공통 레이아웃(`src/views/layout.ts`)과 홈 화면 `GET /`
- [ ] `GET /api/patients` → `{ success: true, data: { patients: [] } }`
- [ ] `npm run dev`로 서버 실행
- 완료 기준: `/`가 200으로 열리고 Pico 스타일이 적용되며,
  `/api/patients`가 200과 빈 목록 JSON을 반환한다.

## Phase 2. 레이아웃 확장과 404
- [ ] 공통 레이아웃에 푸터·페이지 타이틀 확장
- [ ] 없는 경로에 대한 HTML 404 페이지
- [ ] 네비게이션 링크는 대상 페이지가 생기는 Phase 5·6에서 추가
- 완료 기준: 모든 페이지가 같은 레이아웃을 쓰고, 없는 경로는 404 HTML을 반환한다.

## Phase 3. DB 연결
- [ ] `src/db.ts`에서 `node:sqlite` `DatabaseSync` 초기화 (`data/clinic.db`)
- [ ] `patients`, `prescriptions` 테이블 생성 (없으면 생성)
- [ ] 서버 시작 시 초기화 실행
- 완료 기준: 서버 재시작 후에도 DB 파일과 테이블이 유지된다.

## Phase 4. 증상 상수
- [ ] `src/symptoms.ts`에 증상 5종 정의 (id, 표시 이름, 설명)
- [ ] 접수 폼과 상세 페이지에서 같은 상수 사용
- 완료 기준: 증상 이름이 한 곳에서만 정의된다.

## Phase 5. 환자 접수
- [ ] `GET /patients/new` 접수 폼 (이름, 모델명, 증상 선택)
- [ ] `POST /patients` 저장 후 상세 페이지로 리다이렉트
- [ ] 빈 이름/미정의 증상은 400과 오류 메시지
- 완료 기준: 접수한 환자가 DB에 저장되고 상세 페이지가 열린다.

## Phase 6. 환자 목록
- [ ] `GET /` 환자 목록 표시 (이름, 모델, 증상, 접수일)
- [ ] 환자가 없을 때 빈 상태 안내
- [ ] 각 행에서 상세 페이지로 이동
- 완료 기준: 접수한 환자가 목록에 즉시 나타난다.

## Phase 7. 환자 상세와 404
- [ ] `GET /patients/:id` 상세 조회
- [ ] 존재하지 않는 ID는 404 페이지
- 완료 기준: 잘못된 ID 접근 시 404가, 정상 ID는 상세가 표시된다.

## Phase 8. 처방전 기록
- [ ] 상세 페이지에 처방 폼 (컨텍스트 주입 내용)
- [ ] `POST /patients/:id/prescriptions` 저장
- [ ] 처방 이력을 최신순으로 표시
- 완료 기준: 처방을 기록하면 새로고침 후에도 이력에 남는다.

## Phase 9. 오류 처리 정리
- [ ] 공통 404/500 응답 템플릿
- [ ] 폼 검증 실패 시 입력값 유지와 오류 표시
- 완료 기준: 비정상 입력에서도 서버가 죽지 않고 HTML 오류를 반환한다.

## Phase 10. 핵심 경로 테스트
- [ ] `node:test` 기반 테스트 추가
- [ ] 접수 → 목록 → 상세 → 처방 → 404 순서 검증
- [ ] 테스트용 임시 DB(`:memory:` 또는 임시 파일) 사용
- 완료 기준: `npm test`가 통과한다.

## Phase 11. MVP 마무리
- [ ] README에 기능/스크린 흐름/실행 방법 정리
- [ ] 재시작 후 데이터 유지 수동 확인
- [ ] `npm run dev` 클린 실행 확인
- 완료 기준: mission.md의 성공 기준 4개를 모두 만족한다.

## 범위 밖 (후속)
- 로그인/다중 사용자
- `/clear` 처방
- 검색·필터·페이지네이션
- 증상 통계 대시보드
- 배포/도커 이미지
