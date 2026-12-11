import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { initDatabase } from "./db.ts";

function makeApp() {
  const db = initDatabase(":memory:");
  return { db, app: createApp(db) };
}

describe("500 오류 템플릿", () => {
  it("returns the HTML 500 page when the handler throws", async () => {
    const db = initDatabase(":memory:");
    db.close();
    const app = createApp(db);

    const res = await app.request("/");

    expect(res.status).toBe(500);
    expect(res.headers.get("content-type")).toContain("text/html");

    const html = await res.text();
    expect(html).toContain("<title>500 | Agent Clinic</title>");
    expect(html).toContain("서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    expect(html).toContain('<a href="/">홈으로 돌아가기</a>');
    expect(html).toContain("AI 에이전트를 위한 진료 기록장");
    expect(html).not.toContain("is not open");
  });
});

describe("비정상 입력 후 서버 생존", () => {
  it("keeps responding 200 after a run of invalid requests", async () => {
    const { app } = makeApp();

    const emptyBody = await app.request("/patients", { method: "POST" });
    expect(emptyBody.status).toBe(400);

    const plainBody = await app.request("/patients", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "x",
    });
    expect(plainBody.status).toBe(400);

    const missingPatient = await app.request(
      "/patients/999999/prescriptions",
      {
        method: "POST",
        body: new URLSearchParams({ content: "x" }),
      },
    );
    expect(missingPatient.status).toBe(404);

    const home = await app.request("/");
    expect(home.status).toBe(200);

    const api = await app.request("/api/patients");
    expect(api.status).toBe(200);
    await expect(api.json()).resolves.toEqual({
      success: true,
      data: { patients: [] },
    });
  });

  it("retains the entered model when the intake form fails validation", async () => {
    const { app } = makeApp();

    const res = await app.request("/patients", {
      method: "POST",
      body: new URLSearchParams({
        name: "",
        model: "kept-model",
        symptom: "hallucination",
        severity: "low",
      }),
    });

    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).toContain("이름을 입력해 주세요.");
    expect(html).toContain('value="kept-model"');
    expect(html).toContain('value="hallucination" selected');
  });
});
