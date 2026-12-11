import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { initDatabase } from "./db.ts";

describe("핵심 경로: 접수 → 목록 → 상세 → 처방 → 404", () => {
  it("한 시나리오로 전체 흐름이 순서대로 동작한다", async () => {
    const db = initDatabase(":memory:");
    const app = createApp(db);
    const postForm = (path: string, fields: Record<string, string>) =>
      app.request(path, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(fields).toString(),
      });

    // 1. 접수
    const intake = await postForm("/patients", {
      name: "flow-agent",
      model: "model-flow",
      symptom: "context-rot",
      severity: "high",
    });
    expect(intake.status).toBe(302);
    expect(intake.headers.get("location")).toBe("/patients/1");

    // 2. 목록에 나타남
    const list = await (await app.request("/")).text();
    expect(list).toContain("flow-agent");
    expect(list).toContain("model-flow");
    expect(list).toContain("컨텍스트 부패");
    expect(list).toContain("높음");
    expect(list).toContain('href="/patients/1"');
    expect(list).not.toContain("아직 등록된 환자가 없습니다.");

    const apiBody = (await (await app.request("/api/patients")).json()) as {
      data: { patients: { name: string; severity: string }[] };
    };
    expect(apiBody.data.patients).toEqual([
      expect.objectContaining({ name: "flow-agent", severity: "high" }),
    ]);

    // 3. 상세
    let detail = await (await app.request("/patients/1")).text();
    expect(detail).toContain("model-flow");
    expect(detail).toContain("컨텍스트 부패");
    expect(detail).toContain("아직 처방 이력이 없습니다.");

    // 4. 처방 2건 기록
    const first = await postForm("/patients/1/prescriptions", {
      content: "첫 번째 처방: 지시 요약 추가",
    });
    expect(first.status).toBe(302);
    expect(first.headers.get("location")).toBe("/patients/1");

    const second = await postForm("/patients/1/prescriptions", {
      content: "두 번째 처방: 규칙 재주입",
    });
    expect(second.status).toBe(302);

    // 5. 처방 이력이 최신순으로 표시됨
    detail = await (await app.request("/patients/1")).text();
    expect(detail).toContain("첫 번째 처방: 지시 요약 추가");
    expect(detail).toContain("두 번째 처방: 규칙 재주입");
    expect(detail.indexOf("두 번째 처방")).toBeLessThan(
      detail.indexOf("첫 번째 처방"),
    );

    // 6. 없는 ID·경로는 404
    const missing = await app.request("/patients/999999");
    expect(missing.status).toBe(404);
    expect(await missing.text()).toContain("페이지를 찾을 수 없습니다.");

    const nowhere = await app.request("/no-such-page");
    expect(nowhere.status).toBe(404);
    expect(await nowhere.text()).toContain("페이지를 찾을 수 없습니다.");
  });
});
