# Frontend Design Enhancement 요구사항

## 목표

공식 `frontend-design` 스킬의 설계 원칙(주제에서 출발한 차별화된 디자인,
토큰 기반 계획, 과잉 장식 제거)을 적용해 Agent Clinic 화면을
"AI 에이전트 진료 차트"라는 주제로 고도화한다.

설계 토큰:

- **색**: Pico 기본 잉크 유지, 강조색은 진료·기록을 연상시키는 틸 그린
  `#0f766e`(primary), hover `#115e59`. 심각도 뱃지 색은 기존 규칙 유지.
- **타이포**: 오프라인 제약상 시스템 폰트 스택(Pico 기본). 제목은 굵기와
  자간만 조정한다.
- **레이아웃**: 좌측 정렬 기본. 헤더 하단 헤어라인, 브랜드 십자 마크,
  목록 테이블 스크롤 래퍼, 처방 이력 타임라인.
- **원칙**: "진료 차트" — 기록의 흔적이 보이는 화면. 번호 마커는 실제
  순서인 진료 흐름 단계에만 쓰고, 카드 남발·그라데이션 장식을 쓰지 않는다.

## 이번 범위 (In Scope)

1. **`public/style.css` 토큰 확장**
   - `:root`에서 Pico primary 변수(`--pico-primary-background` 등)를
     틸 그린으로 override한다 (Pico v2.1.1 변수 체계 사용).
   - `.logo-mark` 십자 마크, `.table-scroll` 가로 스크롤 래퍼,
     `.prescription-item` 타임라인, `:focus-visible` 포커스 표시,
     `.error-code` 오류 코드 제목 색 규칙을 최소로 추가한다.
2. **공통 레이아웃 (`src/views/layout.ts`)**
   - 브랜드 링크에 십자 마크(`<span class="logo-mark" aria-hidden="true">`)
     를 붙인다. 장식 요소이므로 스크린리더에서 제외한다.
3. **홈 (`src/views/home.ts`)**
   - 헤더에 접수 CTA(`role="button"`)를 항상 보이게 한다.
   - 빈 상태의 흐름 안내를 순서 목록(`ol`: 접수 → 상세 확인 → 처방 기록)으로
     바꾼다. 실제 순서이므로 번호가 정보를 전달한다.
   - 테이블을 `.table-scroll` 래퍼로 감싼다 (모바일 가로 넘침 방지).
4. **접수 폼 (`src/views/patient-form.ts`)**
   - 입력을 `fieldset`/`legend`로 묶는다: "환자 정보"(이름·모델명),
     "증상·심각도"(증상·심각도).
5. **상세 (`src/views/patient-detail.ts`)**
   - 처방 이력 항목에 `prescription-item` 클래스를 붙여 타임라인으로 표시한다
     (최신순이라는 실제 순서 구조).
6. **오류 페이지 (`src/views/not-found.ts`, `server-error.ts`)**
   - 상태 코드 제목에 `error-code` 클래스를 붙인다.

## 비기능 요구사항

- `specs/tech-stack.md` 유지: Pico 로컬, CDN·웹폰트·JS 없음, 커스텀 CSS는
  `public/style.css`에만 최소로 둔다.
- 라우트·DB·API 계약은 변경하지 않는다. 화면 문구 계약(빈 상태, 오류 메시지,
  타이틀 규칙)은 유지한다.
- 사용자 입력은 계속 `escapeHtml`을 거친다. 색상만으로 정보를 전달하지 않는다
  (심각도 뱃지는 한국어 라벨 병기 유지).
- 포커스 표시와 기본 대비를 유지한다 (품질 하한).

## 제외 범위 (Out of Scope)

- 웹폰트·아이콘 라이브러리·클라이언트 JS 도입 (tech-stack 금지)
- 다크 모드 토글, 테마 전환 UI
- Phase 10 핵심 경로 테스트, Phase 11 MVP 마무리 (README 등)

## 수용 기준

1. **Given** 모든 페이지를 열면, **When** HTML을 확인하면, **Then** 브랜드
   십자 마크와 틸 그린 primary가 적용되고 `/style.css`가 200으로 서빙된다.
2. **Given** 환자가 없을 때, **When** 홈을 열면, **Then** 접수 CTA와
   진료 흐름 순서 목록(접수 → 상세 확인 → 처방 기록)이 보인다.
3. **Given** 환자가 있을 때, **When** 홈을 열면, **Then** 테이블이
   `.table-scroll` 래퍼 안에 있고 심각도 뱃지가 유지된다.
4. **Given** 접수 페이지를 열면, **When** 폼을 확인하면, **Then**
   "환자 정보"와 "증상·심각도" 그룹으로 묶여 있다.
5. **Given** 처방 이력이 있을 때, **When** 상세를 열면, **Then** 처방 항목이
   타임라인(`prescription-item`)으로 최신순 표시된다.
6. **Given** 없는 경로를 열면, **When** 404 페이지를 확인하면, **Then**
   오류 코드 제목에 `error-code`가 붙고 기존 문구 계약이 유지된다.
7. **Given** 저장소를 새로 받았을 때, **When** `npm run typecheck && npm test`
   를 실행하면, **Then** 타입 에러 0건이고 전체 테스트가 통과한다.
