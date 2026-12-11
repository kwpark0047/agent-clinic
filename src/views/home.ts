import { SEVERITY_LABELS, type Patient } from "../routes/patients.ts";
import { getSymptom } from "../symptoms.ts";
import { escapeHtml } from "./escape.ts";
import { layout, type LayoutUser } from "./layout.ts";

export function homePage(patients: readonly Patient[], user?: LayoutUser): string {
  const listHtml =
    patients.length === 0
      ? `        <article>
          <p>아직 등록된 환자가 없습니다.</p>
          <ol>
            <li>환자 접수하기</li>
            <li>상세 페이지에서 증상 확인하기</li>
            <li>처방(컨텍스트 주입) 기록하기</li>
          </ol>
        </article>`
      : `        <div class="table-scroll">
        <table>
          <thead>
            <tr><th>이름</th><th>모델</th><th>증상</th><th>심각도</th><th>접수일</th></tr>
          </thead>
          <tbody>
${patients
  .map((patient) => {
    const symptomName = getSymptom(patient.symptom)?.name ?? patient.symptom;
    return `            <tr><td><a href="/patients/${patient.id}">${escapeHtml(patient.name)}</a></td><td>${escapeHtml(patient.model)}</td><td>${escapeHtml(symptomName)}</td><td><span class="severity severity-${escapeHtml(patient.severity)}">${escapeHtml(SEVERITY_LABELS[patient.severity])}</span></td><td><time datetime="${escapeHtml(patient.createdAt)}">${escapeHtml(patient.createdAt.slice(0, 10))}</time></td></tr>`;
  })
  .join("\n")}
          </tbody>
        </table>
        </div>`;

  const body = `      <header>
        <h1>Agent Clinic</h1>
        <p>할루시네이션, 컨텍스트 부패, 기억 상실에 시달리는 AI 에이전트를 위한 진료 기록장입니다.</p>
        <p><a role="button" href="/patients/new">환자 접수하기</a></p>
      </header>

      <section>
        <h2>환자 목록</h2>
${listHtml}
      </section>`;

  return layout({ title: "Agent Clinic", body, user });
}
