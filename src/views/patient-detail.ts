import type { Prescription } from "../db.ts";
import { SEVERITY_LABELS, type Patient } from "../routes/patients.ts";
import { getSymptom } from "../symptoms.ts";
import { escapeHtml } from "./escape.ts";
import { layout, type LayoutUser } from "./layout.ts";

export type PatientDetailOptions = {
  prescriptions?: readonly Prescription[];
  error?: string;
  content?: string;
  user?: LayoutUser;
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
      ? `        <p>아직 처방 이력이 없습니다.</p>`
      : prescriptions
          .map(
            (prescription) =>
              `        <article class="prescription-item"><p>${escapeHtml(prescription.content)}</p><p><time datetime="${escapeHtml(prescription.createdAt)}">${escapeHtml(prescription.createdAt.slice(0, 10))}</time></p></article>`,
          )
          .join("\n");

  const body = `      <header>
        <h1>${escapeHtml(patient.name)}</h1>
      </header>

      <section>
        <dl>
          <dt>모델명</dt>
          <dd>${escapeHtml(patient.model)}</dd>
          <dt>증상</dt>
          <dd>${escapeHtml(symptomName)} — ${escapeHtml(symptomDescription)}</dd>
          <dt>심각도</dt>
          <dd><span class="severity severity-${escapeHtml(patient.severity)}">${escapeHtml(SEVERITY_LABELS[patient.severity])}</span></dd>
          <dt>접수일</dt>
          <dd><time datetime="${escapeHtml(patient.createdAt)}">${escapeHtml(patient.createdAt.slice(0, 10))}</time></dd>
        </dl>
      </section>

      <section>
        <h2>처방 기록</h2>
${errorHtml}        <form method="post" action="/patients/${patient.id}/prescriptions">
          <label for="content">
            처방 내용 (컨텍스트 주입)
            <textarea id="content" name="content" required aria-describedby="content-help">${escapeHtml(options.content ?? "")}</textarea>
            <small id="content-help">주입한 규칙이나 정보를 기록합니다. 이력은 최신순으로 아래에 남습니다.</small>
          </label>
          <button type="submit">처방 기록하기</button>
        </form>
      </section>

      <section>
        <h2>처방 이력</h2>
${historyHtml}
      </section>

      <p><a href="/">환자 목록으로 돌아가기</a></p>`;

  return layout({
    title: `${escapeHtml(patient.name)} | Agent Clinic`,
    body,
    user: options.user,
  });
}
