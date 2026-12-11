import { SEVERITY_LABELS, type Patient } from "../routes/patients.ts";
import { getSymptom } from "../symptoms.ts";
import { escapeHtml } from "./escape.ts";
import { layout } from "./layout.ts";

export function homePage(patients: readonly Patient[]): string {
  const listHtml =
    patients.length === 0
      ? `        <p>아직 등록된 환자가 없습니다.</p>
        <p><a href="/patients/new">환자 접수하기</a></p>`
      : `        <table>
          <thead>
            <tr><th>이름</th><th>모델</th><th>증상</th><th>심각도</th><th>접수일</th></tr>
          </thead>
          <tbody>
${patients
  .map((patient) => {
    const symptomName = getSymptom(patient.symptom)?.name ?? patient.symptom;
    return `            <tr><td><a href="/patients/${patient.id}">${escapeHtml(patient.name)}</a></td><td>${escapeHtml(patient.model)}</td><td>${escapeHtml(symptomName)}</td><td>${escapeHtml(SEVERITY_LABELS[patient.severity])}</td><td>${escapeHtml(patient.createdAt.slice(0, 10))}</td></tr>`;
  })
  .join("\n")}
          </tbody>
        </table>`;

  const body = `      <header>
        <h1>Agent Clinic</h1>
        <p>할루시네이션, 컨텍스트 부패, 기억 상실에 시달리는 AI 에이전트를 위한 진료 기록장입니다.</p>
      </header>

      <section>
        <h2>환자 목록</h2>
${listHtml}
      </section>`;

  return layout({ title: "Agent Clinic", body });
}
