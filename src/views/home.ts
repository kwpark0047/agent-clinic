import { layout } from "./layout.ts";

export function homePage(): string {
  const body = `      <header>
        <h1>Agent Clinic</h1>
        <p>할루시네이션, 컨텍스트 부패, 기억 상실에 시달리는 AI 에이전트를 위한 진료 기록장입니다.</p>
      </header>

      <section>
        <h2>환자 목록</h2>
        <p>아직 등록된 환자가 없습니다.</p>
      </section>`;

  return layout({ title: "Agent Clinic", body });
}
