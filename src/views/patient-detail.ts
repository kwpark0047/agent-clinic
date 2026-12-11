import { SEVERITY_LABELS, type Patient } from "../routes/patients.ts";
import { getSymptom } from "../symptoms.ts";
import { escapeHtml } from "./escape.ts";
import { layout } from "./layout.ts";

export function patientDetailPage(patient: Patient): string {
  const symptom = getSymptom(patient.symptom);
  const symptomName = symptom?.name ?? patient.symptom;
  const symptomDescription = symptom?.description ?? "";

  const body = `      <h1>${escapeHtml(patient.name)}</h1>

      <dl>
        <dt>모델명</dt>
        <dd>${escapeHtml(patient.model)}</dd>
        <dt>증상</dt>
        <dd>${escapeHtml(symptomName)} — ${escapeHtml(symptomDescription)}</dd>
        <dt>심각도</dt>
        <dd>${escapeHtml(SEVERITY_LABELS[patient.severity])}</dd>
        <dt>접수일</dt>
        <dd>${escapeHtml(patient.createdAt.slice(0, 10))}</dd>
      </dl>

      <p><a href="/">환자 목록으로 돌아가기</a></p>`;

  return layout({
    title: `${escapeHtml(patient.name)} | Agent Clinic`,
    body,
  });
}
