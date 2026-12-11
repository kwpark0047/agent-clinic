import { SEVERITIES, SEVERITY_LABELS } from "../routes/patients.ts";
import { SYMPTOMS } from "../symptoms.ts";
import { escapeHtml } from "./escape.ts";
import { layout } from "./layout.ts";

export type IntakeFormValues = {
  name: string;
  model: string;
  symptom: string;
  severity: string;
};

type IntakeFormOptions = {
  error?: string;
  values?: IntakeFormValues;
};

export function intakeFormPage({ error, values }: IntakeFormOptions = {}): string {
  const symptomOptions = SYMPTOMS.map((symptom) => {
    const selected = values?.symptom === symptom.id ? " selected" : "";
    return `          <option value="${escapeHtml(symptom.id)}"${selected}>${escapeHtml(symptom.name)}</option>`;
  }).join("\n");

  const severityOptions = SEVERITIES.map((severity) => {
    const selected = values?.severity === severity ? " selected" : "";
    return `          <option value="${escapeHtml(severity)}"${selected}>${escapeHtml(SEVERITY_LABELS[severity])} (${escapeHtml(severity)})</option>`;
  }).join("\n");

  const errorHtml = error
    ? `      <p role="alert">${escapeHtml(error)}</p>\n`
    : "";

  const body = `      <header>
        <h1>환자 접수</h1>
        <p>새 에이전트 환자를 등록합니다.</p>
      </header>

${errorHtml}      <form method="post" action="/patients">
        <label>
          이름
          <input type="text" name="name" required value="${escapeHtml(values?.name ?? "")}">
        </label>

        <label>
          모델명
          <input type="text" name="model" required value="${escapeHtml(values?.model ?? "")}">
        </label>

        <label>
          증상
          <select name="symptom" required>
${symptomOptions}
        </select>
        </label>

        <label>
          심각도
          <select name="severity" required>
${severityOptions}
        </select>
        </label>

        <button type="submit">접수하기</button>
      </form>

      <p><a href="/">목록으로 돌아가기</a></p>`;

  return layout({ title: "환자 접수 | Agent Clinic", body });
}
