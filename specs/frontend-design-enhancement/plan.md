# Frontend Design Enhancement 구현 계획

각 Step은 독립적으로 검증 가능하게 쓰고, 앞 Step이 끝나야 다음 Step으로 간다.
설계 근거는 [requirements.md](requirements.md)의 토큰 정의를 따른다.

## Step 1. `public/style.css` 토큰 확장

- [x] `:root`에 Pico primary 틸 그린 override 추가
      (`--pico-primary-background: #0f766e` 등, Pico v2.1.1 변수명 확인 후 작성)
- [x] `.logo-mark`(십자 마크), `.table-scroll`, `.prescription-item`
      타임라인, `:focus-visible`, `.error-code` 규칙 추가

**검증**
```sh
curl -s http://localhost:3000/style.css | grep -E "pico-primary-background|logo-mark|prescription-item"
```

**완료 조건:** 틸 그린 변수와 신규 클래스가 CSS에 존재한다.

## Step 2. 레이아웃·홈 적용

- [x] `src/views/layout.ts`: 브랜드 링크에 `logo-mark` span 추가
      (`aria-hidden="true"`)
- [x] `src/views/home.ts`: 헤더에 접수 CTA 상시 표시, 빈 상태 흐름 안내를
      `ol` 순서 목록으로 교체, 테이블을 `.table-scroll`로 래핑

**검증**
```sh
curl -s http://localhost:3000/ | grep -E "logo-mark|환자 접수하기"
```

**완료 조건:** 브랜드 마크와 CTA가 홈 HTML에 존재한다.

## Step 3. 폼·상세·오류 페이지 적용

- [x] `src/views/patient-form.ts`: `fieldset`/`legend` 그룹화
      ("환자 정보", "증상·심각도")
- [x] `src/views/patient-detail.ts`: 처방 이력 항목에 `prescription-item`
- [x] `src/views/not-found.ts`, `src/views/server-error.ts`:
      `h1`에 `error-code` 클래스

**검증**
```sh
curl -s http://localhost:3000/patients/new | grep -E "환자 정보|증상·심각도"
```

**완료 조건:** 폼 그룹과 오류 코드 클래스가 HTML에 존재한다.

## Step 4. 테스트 추가·갱신

- [x] 디자인 요소 단언 추가 (`src/patients-pages.test.ts` 디자인 describe 확장
      또는 신규): `/style.css` 서빙+토큰, 홈 순서 목록, 폼 fieldset,
      상세 타임라인 클래스
- [x] 기존 문구 계약이 깨지면 테스트를 갱신하고 이유를 validation에 기록

**검증**
```sh
npm run typecheck
npm test
```

**완료 조건:** 타입 에러 0건, 전체 테스트 통과.

## 작업 순서 요약

Step 1 → Step 2 → Step 3 → Step 4 (순차. Step 2~3은 서로 다른 뷰 파일이라
독립적이나 같은 CSS에 의존하므로 Step 1 뒤에 둔다)

## 진행 상태

- [x] Step 1. `public/style.css` 토큰 확장
- [x] Step 2. 레이아웃·홈 적용
- [x] Step 3. 폼·상세·오류 페이지 적용
- [x] Step 4. 테스트 추가·갱신
