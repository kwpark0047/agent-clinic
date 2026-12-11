---
name: sdd-feature-spec
description: Agent Clinic의 다음 Phase/기능 스펙을 작성할 때 사용한다. specs/roadmap.md에서 다음 Phase를 확인하고 브랜치를 만든 뒤, 핵심 의사결정 질문을 먼저 하고, specs/<feature-name>/에 requirements.md·plan.md·validation.md를 작성하며, 코드 없이 스펙만 커밋하도록 안내한다.
---

# SDD Feature Spec — Agent Clinic

Agent Clinic의 반복적인 Feature Spec 작성 워크플로우를 재사용한다. 이 스킬의
범위는 **스펙 문서 3종 작성까지**다. 구현 코드를 작성하지 않는다. 구현은 스펙
커밋과 사용자 검토·승인 후 별도 작업으로 시작한다.

## 필수 선행 읽기

파일을 쓰기 전에 아래를 실제로 읽고 상충 여부를 확인한다. 읽지 않고 템플릿이나
범위를 추측하지 않는다.

- `specs/roadmap.md` — 다음 Phase, Phase별 완료 기준, 순서 설계 근거
- `specs/definition-of-done.md` — 완료 판정과 체크박스 규칙 (“실행 후에만 체크한다”)
- `specs/mission.md` — 목적, 타깃 사용자, MVP 성공 기준
- `specs/tech-stack.md` — 허용/금지 기술, 실행 명령, 디렉터리 구조
- `specs/glossary.md` — 도메인 용어와 용어 사용 규칙
- `specs/non-goals.md` — 하지 않는 것과 MVP 제외 범위
- 가장 최근 Phase의 `specs/phase-*/requirements.md`, `plan.md`, `validation.md`
  — 문서 형식·표기·검증 수준을 맞추기 위해

## 워크플로우

### 1. `specs/roadmap.md`에서 다음 Phase 확인 후 브랜치 생성

1. `git status --short --branch`로 작업 트리와 현재 브랜치를 확인한다.
   - 작업 트리가 더럽다면 멈추고 어떤 변경이 있는지 보고한다. 사용자 변경을
     stash, 되돌리기, 덮어쓰지 않는다.
2. roadmap의 완료 판정을 따른다.
   - 다음 Phase는 원칙적으로 **첫 번째 미완료 Phase**다. 체크박스만으로 판단하지
     말고 roadmap의 완료 선언과 `definition-of-done.md`의 Phase별 증거를 함께 본다.
   - 앞 Phase가 완료 선언되지 않았으면 다음 Phase로 넘어가지 않고 그 사실을 알린다.
   - 사용자가 특정 Phase/기능을 지명하면 그 대상을 쓰되, roadmap 순서와 다르면
     어떤 근거로 건너뛰는지 질문 단계(2번)에서 확인한다.
   - roadmap의 “순서 설계 근거”에 있는 선행 관계를 존중한다.
     (예: API 계약 → DB → 증상 상수 → 접수 폼 순서)
3. `<feature-name>`을 정한다.
   - roadmap Phase이면 `phase-<n>-<kebab-slug>` 형식을 쓴다.
     예: `phase-2-layout-and-404`
   - Phase가 아닌 기능이면 kebab-case slug만 쓴다. 예: `add-vitest`
   - 같은 이름의 `specs/<feature-name>/`이 이미 있으면 덮어쓰지 말고 멈춘 뒤,
     기존 스펙을 읽고 개정할지 새 이름으로 갈지 사용자에게 묻는다.
4. 브랜치를 만든다 (없으면 생성, 있으면 전환하고 어느 쪽인지 보고한다).

   ```sh
   git switch -c spec/<feature-name>
   # 이미 있는 브랜치면: git switch spec/<feature-name>
   ```

   브랜치 생성은 파일 작성 허가가 아니다. 스펙 파일은 아래 질문 게이트를 통과한
   뒤에만 쓴다.

### 2. 파일 작성 전 핵심 의사결정 질문 먼저 하기 (필수 게이트)

**이 단계가 끝나기 전에는 `specs/<feature-name>/` 디렉터리도, 문서 파일도,
roadmap 체크박스도 만들거나 수정하지 않는다.**

- 사용자가 이미 답한 항목은 다시 묻지 않는다. 남은 핵심 결정만 묻는다.
- 질문 도구가 있으면 `question` 도구를, 없으면 대화로 묻고 **답변을 기다린다**.
  핵심 결정을 에이전트 마음대로 채워서 먼저 파일을 쓰지 않는다.
- 질문은 보통 3~5개로 제한하고, 각 질문에는 roadmap/tech-stack 근거를 둔
  추천안을 먼저 제시한다. 다음을 포함해 이 Phase에 실제로 갈리는 것만 묻는다.

  | 질문 | 확인할 것 |
  | --- | --- |
  | 대상과 이름 | 이 Phase/기능이 맞는지, `<feature-name>`과 Phase 번호가 맞는지 |
  | 범위 | In Scope에 넣을 것 / 다음 Phase로 미룰 것 (Out of Scope를 명시) |
  | 화면·API 계약 | 경로, 상태 코드, 응답 형식 `{success, data}`, 오류 코드와 메시지 |
  | 데이터 | 지금 확정할 필드/테이블, 아니면 자리표시만 둘지, 저장소의 단일 출처 |
  | 검증 방식 | curl, 브라우저 수동 확인, Vitest 중 무엇을 완료 증거로 삼을지 |

- 답변을 받으면 확정된 결정을 bullet로 요약해 보여준다.
- 답변이 `mission.md`, `tech-stack.md`, `non-goals.md`, `glossary.md`,
  `roadmap.md`와 충돌하면 파일을 쓰기 전에 충돌을 지적하고 해결 방향을 묻는다.
  (예: 금지 기술, MVP 제외 기능, 이미 다음 Phase로 예약된 범위)
- 답변 때문에 대상 Phase나 이름이 바뀌면 1번으로 돌아가 feature-name과 브랜치를
  다시 정한 뒤에 파일을 쓴다.

### 3. `specs/<feature-name>/`에 문서 3종 작성

```text
specs/<feature-name>/
├── requirements.md   # 무엇을 만들 것인가 (수용 기준)
├── plan.md           # 어떤 순서로 만들 것인가 (검증 가능한 Step)
└── validation.md     # 무엇으로 확인하는가 (실행 가능한 DoD)
```

공통 규칙:

- 본문은 한국어, 코드 식별자·URL·파일 경로는 영어로 쓴다. (`glossary.md` 규칙)
- 세 문서는 서로 링크로 연결하고, `roadmap.md`의 Phase 완료 기준과 어긋나지 않게 쓴다.
- 작성 시점에는 어떤 체크박스도 체크하지 않는다. 구현과 실행 검증 뒤에만 체크한다.
- 검증 결과는 미리 “통과”로 채우지 않는다. `실행 결과`는 “미실행” 상태로 둔다.
- 확정되지 않은 계약(응답 형식, 필드, 오류 코드)은 지어내지 않는다. 질문
  단계에서 확정했거나, roadmap에 명시된 것만 쓴다.

#### `requirements.md` 골격

```markdown
# Phase <n> 요구사항 — <제목>

## 목표
한 번의 확인 가능한 결과로 1~2문장.

## 이번 Phase 범위 (In Scope)
1. **<구분>** — 구체적인 경로, 파일, 계약.

## 화면 명세 — `<METHOD path>` (화면이 있을 때)
상태 코드, Content-Type, title, 본문 구성, 빈 상태 문구를 표로.

## API 명세 — `<METHOD path>` (API가 있을 때)
요청, 파라미터 표, 성공/오류 응답 JSON.
응답은 `{ success, data }`, 오류는
`{ success: false, error: { code, message } }` 형식을 따른다.

## 데이터 (DB/도메인 변경이 있을 때)
테이블·필드·제약, 단일 출처 상수, 자리표시로 남길 것.

## 비기능 요구사항
tech-stack 허용 범위, strict 타입, 오프라인 실행 등 이 Phase에 닿는 것만.

## 제외 범위 (Out of Scope)
미루는 항목마다 어느 Phase에서 하는지 명시한다.

## 수용 기준
1. Given ... When ... Then ... (번호를 붙여 validation 항목과 대응시킨다)
```

#### `plan.md` 골격

각 Step은 독립적으로 검증 가능하게 쓰고, 앞 Step이 끝나야 다음 Step으로 간다.

```markdown
# Phase <n> 구현 계획 — <제목>

## Step 1. <동작>
- [ ] `<정확한 파일 경로>`에 할 일 (구체값·계약 포함)

**검증**
​```sh
<실제로 실행할 명령>
​```

**완료 조건:** 검증 결과가 나왔을 때 무엇이 보여야 하는지.

## 작업 순서 요약
Step 1 → Step 2 → ... (의존성과 병렬 가능 구간을 명시)

## 진행 상태
- [ ] Step 1. ...
```

- 파일 경로는 실제 저장소 기준으로 쓴다. (`src/routes/`, `src/views/`, `src/db.ts` 등)
- 같은 파일을 편집하는 Step은 “병렬 가능”이라고 쓰지 말고 순차라고 명시한다.
- README/roadmap 갱신은 구현 단계의 마지막 Step으로 넣되, 이 스킬에서는
  실행하지 않고 계획으로만 남긴다.

#### `validation.md` 골격

`definition-of-done.md`의 네 층위 중 “DoD 체크리스트” 층위다. 문서가 아니라
실행할 명령을 쓴다.

```markdown
# Phase <n> 검증 — <제목>

아래 항목을 실제로 실행하고 결과를 기록한다.
모든 필수 항목이 통과해야 완료로 본다.

## A. 환경·정적 검사
- [ ] **A1. Node 버전**
  ​```sh
  node -v
  ​```
  기대: `v24` 이상.

## B. 서버 기동 (해당 시)
## C. 화면·API 계약 (해당 시)
## D. 브라우저 수동 확인 (UI가 있을 때)
## E. 문서·이력
## F. 자동 테스트 (해당 시)

## 실패 시 처리
| 증상 | 확인 |

## 완료 선언 조건
requirements의 수용 기준과 대응하는 문장.

## 실행 결과
| 항목 | 결과 | 근거 |
|---|---|---|
(작성 시점: 미실행)
```

- A(환경·정적 검사)와 E(문서·이력)는 항상 포함한다. B~D, F는 이 Phase에
  닿는 것만 포함하고, 제외한 그룹을 validation에 억지로 만들지 않는다.
- 기대값은 상태 코드·Content-Type·본문·문구처럼 기계적으로 대조할 수 있게 쓴다.
- 확인하지 못한 항목을 완료로 보고하지 않는다는 규칙을 문서에 명시한다.

### 4. 작성 후 스펙만 남았는지 점검

파일을 다 쓰면 커밋을 안내하기 전에 아래를 확인하고 결과를 보고한다.

```sh
git status --porcelain
git diff --stat
```

- 변경 범위가 `specs/<feature-name>/`의 문서 3종뿐인지 확인한다.
  roadmap 문구와 확정 결정이 어긋났을 때만, 사용자와 합의한 roadmap 수정이
  스펙 변경에 포함될 수 있다. 단, roadmap 완료 체크박스는 이 단계에서
  체크하지 않는다.
- `src/`, `public/`, `package.json` 등 코드 파일이 섞여 있으면 커밋 안내를
  멈추고 무엇이 섞였는지 보고한다. 코드와 스펙을 한 커밋에 섞지 않는다.
- 세 문서의 수용 기준 ↔ validation 항목, roadmap 완료 기준 ↔ 목표가
  서로 대응하는지 다시 읽고 확인한다.

### 5. 코드 없이 스펙만 커밋하도록 안내하기

자동으로 커밋하지 말고, 아래를 사용자에게 안내하고 승인을 기다린다.
사용자가 커밋을 지시하면 그때만 커밋한다.

```sh
git add specs/<feature-name>/
git commit -m "docs: add <feature-name> spec"
git show --stat HEAD   # 스펙 파일만 포함됐는지 확인
```

- 커밋 메시지는 Conventional Commits를 따른다. 스펙은 `docs:`를 쓴다.
  예: `docs: add phase-2-layout-and-404 spec`
- 구현 코드는 이 커밋에 넣지 않는다. 구현은 스펙 커밋과 사용자 승인 후
  별도 작업(별도 커밋)으로 시작한다.

## 하지 말 것

- 질문 전에 스펙 파일을 먼저 쓰는 것.
- roadmap/plan/validation 체크박스를 실행 전에 체크하는 것.
  (“코드를 썼다 ≠ 완료”, “확인하지 못한 항목은 미해결로 보고”)
- `specs/roadmap.md`를 건너뛰고 기능 범위를 새로 정하는 것.
- `tech-stack.md`의 금지 기술이나 `non-goals.md`의 제외 기능을 스펙에 넣는 것.
  바꾸려면 해당 문서의 절차대로 먼저 결정을 기록하고 승인을 받는다.
- 이 워크플로우 안에서 구현 코드·테스트·DB 파일을 작성하는 것.
- 기존 `specs/<feature-name>/`을 확인 없이 덮어쓰는 것.

## 완료 보고 형식

스펙 작성이 끝나면 아래를 보고한다.

1. 대상 Phase/기능 이름과 브랜치
2. 질문으로 확정한 핵심 결정 요약
3. 작성한 파일 3개 (`requirements.md`, `plan.md`, `validation.md`)
4. 코드 변경이 없음을 `git status` 근거로 확인
5. 권장 커밋 메시지·명령 (스펙만 커밋) — 커밋했다면 `git show --stat` 결과
6. 다음 단계: 스펙 검토·커밋 후 구현 시작 (이 스킬 범위 밖)
