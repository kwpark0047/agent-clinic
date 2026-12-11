import type { Prescription } from "../db.ts";
import { SEVERITY_LABELS, type Patient } from "../routes/patients.ts";
import { getSymptom } from "../symptoms.ts";
import { escapeHtml } from "./escape.ts";
import { layout } from "./layout.ts";

export type PatientDetailOptions = {
  prescriptions?: readonly Prescription[];
  error?: string;
  content?: string;
};

export function patientDetailPage(
  patient: Patient,
  options: PatientDetailOptions = {},
): string {
  const symptom = getSymptom(patient.symptom);
  const symptomName = symptom?.name ?? patient.symptom;
  const symptomDescription = symptom?.description ?? "";
  const prescriptions = options.prescriptions ?? [];
  const errorHtml =
    options.error === undefined
      ? ""
      : `      <p role="alert">${escapeHtml(options.error)}</p>\n`;

  const historyHtml =
    prescriptions.length === 0
      ? `      <p>아직 처방 이력이 없습니다.</p>`
      : `      <ul>\n${prescriptions
          .map(
            (prescription) =>
              `        <li><p>${escapeHtml(prescription.content)}</p><p>${escapeHtml(prescription.createdAt.slice(0, 10))}</p></li>`,
          )
          .join("\n")}\n      </ul>`;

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

      <h2>처방 기록</h2>
${errorHtml}      <form method="post" action="/patients/${patient.id}/prescriptions">
        <label>
          처방 내용 (컨텍스트 주입)
          <textarea name="content" required>${escapeHtml(options.content ?? "")}</textarea>
        </label>
        <button type="submit">처방 기록하기</button>
      </form>

      <h2>처방 이력</h2>
${historyHtml}

      <p><a href="/">환자 목록으로 돌아가기</a></p>`;

  return layout({
    title: `${escapeHtml(patient.name)} | Agent Clinic`,
    body,
  });
}
