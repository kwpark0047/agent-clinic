import { SEVERITIES, SEVERITY_LABELS } from "../routes/patients.ts";
import { SYMPTOMS } from "../symptoms.ts";
import { escapeHtml } from "./escape.ts";
import { layout, type LayoutUser } from "./layout.ts";

export type IntakeFormValues = {
  name: string;
  model: string;
  symptom: string;
  severity: string;
};

type IntakeFormOptions = {
  error?: string;
  values?: IntakeFormValues;
  user?: LayoutUser;
};

export function intakeFormPage({ error, values, user }: IntakeFormOptions = {}): string {
  const symptomOptions = SYMPTOMS.map((symptom) => {
    const selected = values?.symptom === symptom.id ? " selected" : "";
    return `          <option value="${escapeHtml(symptom.id)}"${selected}>${escapeHtml(symptom.name)}</option>`;
  }).join("\n");

  const severityOptions = SEVERITIES.map((severity) => {
    const selected = values?.severity === severity ? " selected" : "";
    return `          <option value="${escapeHtml(severity)}"${selected}>${escapeHtml(SEVERITY_LABELS[severity])} (${escapeHtml(severity)})</option>`;
  }).join("\n");

  const selectedSymptom = SYMPTOMS.find((symptom) => symptom.id === values?.symptom);
  const symptomHelp = selectedSymptom
    ? `${selectedSymptom.name} — ${selectedSymptom.description}`
    : "증상 5종 중 하나를 선택합니다. 선택한 증상의 설명은 상세 페이지에 표시됩니다.";

  const errorHtml = error
    ? `      <p role="alert">${escapeHtml(error)}</p>\n`
    : "";

  const body = `      <header>
        <h1>환자 접수</h1>
        <p>새 에이전트 환자를 등록합니다. 접수 후 상세 페이지에서 증상을 확인하고 처방을 기록할 수 있습니다.</p>
      </header>

${errorHtml}      <form method="post" action="/patients">
        <fieldset>
          <legend>환자 정보</legend>
        <label for="name">
          이름
          <input id="name" type="text" name="name" required aria-describedby="name-help" value="${escapeHtml(values?.name ?? "")}">
          <small id="name-help">관리할 에이전트 이름을 입력합니다. (필수)</small>
        </label>

        <label for="model">
          모델명
          <input id="model" type="text" name="model" required aria-describedby="model-help" value="${escapeHtml(values?.model ?? "")}">
          <small id="model-help">에이전트가 사용하는 모델명을 입력합니다. (필수)</small>
        </label>
        </fieldset>

        <fieldset>
          <legend>증상·심각도</legend>

        <label for="symptom">
          증상
          <select id="symptom" name="symptom" required aria-describedby="symptom-help">
${symptomOptions}
        </select>
          <small id="symptom-help">${escapeHtml(symptomHelp)}</small>
        </label>

        <label for="severity">
          심각도
          <select id="severity" name="severity" required aria-describedby="severity-help">
${severityOptions}
        </select>
          <small id="severity-help">현재 상태의 심각도를 선택합니다. (필수)</small>
        </label>

        </fieldset>

        <button type="submit">접수하기</button>
      </form>

      <p><a href="/">목록으로 돌아가기</a></p>`;

  return layout({ title: "환자 접수 | Agent Clinic", body, user });
}
