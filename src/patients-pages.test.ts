import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { initDatabase, listPatients, listPrescriptions } from "./db.ts";
import { escapeHtml } from "./views/escape.ts";

function makeApp() {
  const db = initDatabase(":memory:");
  return { db, app: createApp(db) };
}

function postForm(app: ReturnType<typeof createApp>, body: Record<string, string>) {
  return app.request("/patients", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString(),
  });
}

function postPrescription(
  app: ReturnType<typeof createApp>,
  patientId: number,
  content: string,
) {
  return app.request(`/patients/${patientId}/prescriptions`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ content }).toString(),
  });
}

async function acceptedPatient(app: ReturnType<typeof createApp>) {
  const res = await postForm(app, {
    name: "prescription-agent",
    model: "model-a",
    symptom: "hallucination",
    severity: "medium",
  });
  expect(res.status).toBe(302);
  return res.headers.get("location") ?? "/patients/1";
}

describe("GET /patients/new", () => {
  it("renders the intake form with symptom and severity options", async () => {
    const { app } = makeApp();

    const res = await app.request("/patients/new");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("<title>환자 접수 | Agent Clinic</title>");
    expect(html).toContain('action="/patients"');
    expect(html).toContain('name="name"');
    expect(html).toContain('name="model"');
    expect(html).toContain('name="symptom"');
    expect(html).toContain('name="severity"');
    expect(html).toContain('value="hallucination"');
    expect(html).toContain("할루시네이션");
    expect(html).toContain('value="critical"');
  });
});

describe("POST /patients", () => {
  it("saves a valid patient and redirects to its detail path", async () => {
    const { app, db } = makeApp();

    const res = await postForm(app, {
      name: "  test-agent  ",
      model: "model-a",
      symptom: "context-rot",
      severity: "high",
    });

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/patients/1");

    const patients = listPatients(db);
    expect(patients).toHaveLength(1);
    expect(patients[0]).toMatchObject({
      id: 1,
      name: "test-agent",
      model: "model-a",
      symptom: "context-rot",
      severity: "high",
    });
    expect(patients[0]?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("rejects an empty name with 400 and retains the model input", async () => {
    const { app, db } = makeApp();

    const res = await postForm(app, {
      name: "   ",
      model: "model-kept",
      symptom: "hallucination",
      severity: "low",
    });

    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).toContain("이름을 입력해 주세요.");
    expect(html).toContain('value="model-kept"');
    expect(listPatients(db)).toEqual([]);
  });

  it("rejects an undefined symptom with 400", async () => {
    const { app, db } = makeApp();

    const res = await postForm(app, {
      name: "agent",
      model: "model-a",
      symptom: "not-a-symptom",
      severity: "low",
    });

    expect(res.status).toBe(400);
    expect(await res.text()).toContain("증상을 선택해 주세요.");
    expect(listPatients(db)).toEqual([]);
  });

  it("rejects an undefined severity with 400", async () => {
    const { app, db } = makeApp();

    const res = await postForm(app, {
      name: "agent",
      model: "model-a",
      symptom: "hallucination",
      severity: "extreme",
    });

    expect(res.status).toBe(400);
    expect(await res.text()).toContain("심각도를 선택해 주세요.");
    expect(listPatients(db)).toEqual([]);
  });

  it("escapes user input in the re-rendered form", async () => {
    const { app } = makeApp();

    const res = await postForm(app, {
      name: "<script>alert(1)</script>",
      model: "",
      symptom: "hallucination",
      severity: "low",
    });

    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("escapeHtml", () => {
  it("escapes the five HTML special characters", () => {
    expect(escapeHtml(`<a href="x">'&'`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;",
    );
  });
});

describe("GET / patient list", () => {
  it("shows the empty state and intake link when there are no patients", async () => {
    const { app } = makeApp();

    const res = await app.request("/");

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("아직 등록된 환자가 없습니다.");
    expect(html).toContain('href="/patients/new"');
    expect(html).toContain('href="/"');
  });

  it("lists an accepted patient with symptom, severity, date, and detail link", async () => {
    const { app } = makeApp();
    await postForm(app, {
      name: "listed-agent",
      model: "model-a",
      symptom: "context-rot",
      severity: "high",
    });

    const res = await app.request("/");

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('href="/patients/1"');
    expect(html).toContain("listed-agent");
    expect(html).toContain("model-a");
    expect(html).toContain("컨텍스트 부패");
    expect(html).toContain("높음");
    expect(html).toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(html).not.toContain("아직 등록된 환자가 없습니다.");
  });

  it("escapes patient names in the list", async () => {
    const { app } = makeApp();
    await postForm(app, {
      name: "<script>alert(1)</script>",
      model: "model-a",
      symptom: "hallucination",
      severity: "low",
    });

    const html = await (await app.request("/")).text();

    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("GET /patients/:id", () => {
  it("shows the detail page for an existing patient", async () => {
    const { app } = makeApp();
    const created = await postForm(app, {
      name: "detail-agent",
      model: "model-x",
      symptom: "memory-loss",
      severity: "critical",
    });
    const location = created.headers.get("location");
    expect(location).toBe("/patients/1");

    const res = await app.request(location ?? "/patients/1");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("<title>detail-agent | Agent Clinic</title>");
    expect(html).toContain("<h1>detail-agent</h1>");
    expect(html).toContain("model-x");
    expect(html).toContain("기억 상실");
    expect(html).toContain("이전에 알던 정보나 지시를 잊는 현상");
    expect(html).toContain("심각");
    expect(html).toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(html).toContain('href="/"');
  });

  it("returns the 404 page for a missing patient id", async () => {
    const { app } = makeApp();

    const res = await app.request("/patients/999999");

    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("<title>404 | Agent Clinic</title>");
    expect(html).toContain("페이지를 찾을 수 없습니다.");
  });

  it.each(["abc", "0", "-1", "1.5"])(
    "returns the 404 page for an invalid id %s",
    async (id) => {
      const { app } = makeApp();

      const res = await app.request(`/patients/${id}`);

      expect(res.status).toBe(404);
      expect(await res.text()).toContain("페이지를 찾을 수 없습니다.");
    },
  );

  it("escapes patient data in the detail page body and title", async () => {
    const { app } = makeApp();
    await postForm(app, {
      name: "<script>alert(1)</script>",
      model: "<b>model</b>",
      symptom: "hallucination",
      severity: "low",
    });

    const res = await app.request("/patients/1");
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).not.toContain("<b>model</b>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&lt;b&gt;model&lt;/b&gt;");
  });
});

describe("POST /patients/:id/prescriptions", () => {
  it("shows the empty history state before any prescription", async () => {
    const { app } = makeApp();
    const location = await acceptedPatient(app);

    const html = await (await app.request(location)).text();

    expect(html).toContain('action="/patients/1/prescriptions"');
    expect(html).toContain('name="content"');
    expect(html).toContain("아직 처방 이력이 없습니다.");
  });

  it("saves a prescription, redirects, and lists history newest first", async () => {
    const { app, db } = makeApp();
    const location = await acceptedPatient(app);

    const first = await postPrescription(app, 1, "첫 번째 처방 내용");
    expect(first.status).toBe(302);
    expect(first.headers.get("location")).toBe(location);

    const second = await postPrescription(app, 1, "두 번째 처방 내용");
    expect(second.status).toBe(302);

    const html = await (await app.request(location)).text();
    expect(html).toContain("첫 번째 처방 내용");
    expect(html).toContain("두 번째 처방 내용");
    expect(html.indexOf("두 번째 처방 내용")).toBeLessThan(
      html.indexOf("첫 번째 처방 내용"),
    );
    expect(html).not.toContain("아직 처방 이력이 없습니다.");
    expect(listPrescriptions(db, 1)).toHaveLength(2);
  });

  it("rejects empty content with 400 and saves nothing", async () => {
    const { app, db } = makeApp();
    await acceptedPatient(app);

    const res = await postPrescription(app, 1, "   ");

    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).toContain("처방 내용을 입력해 주세요.");
    expect(html).toContain("아직 처방 이력이 없습니다.");
    expect(listPrescriptions(db, 1)).toEqual([]);
  });

  it("returns 404 and saves nothing for a missing patient", async () => {
    const { app, db } = makeApp();

    const res = await postPrescription(app, 999999, "처방 내용");

    expect(res.status).toBe(404);
    expect(await res.text()).toContain("페이지를 찾을 수 없습니다.");
    expect(listPrescriptions(db, 999999)).toEqual([]);
  });

  it("escapes prescription content in the detail page", async () => {
    const { app } = makeApp();
    const location = await acceptedPatient(app);
    await postPrescription(app, 1, "<script>alert(1)</script>");

    const html = await (await app.request(location)).text();

    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("디자인 스킬 적용 (UI/UX)", () => {
  it("renders the common layout with brand nav and local stylesheet", async () => {
    const { app } = makeApp();

    const html = await (await app.request("/")).text();

    expect(html).toContain('<link rel="stylesheet" href="/style.css">');
    expect(html).toContain('<span class="logo-mark" aria-hidden="true"></span>Agent Clinic');
    expect(html).toContain('class="container site-footer"');
  });

  it("shows severity badges and time elements in the patient list", async () => {
    const { app } = makeApp();
    await acceptedPatient(app);

    const html = await (await app.request("/")).text();

    expect(html).toContain('class="severity severity-medium"');
    expect(html).toContain("<time datetime=");
  });

  it("shows field help text linked with aria-describedby on the intake form", async () => {
    const { app } = makeApp();

    const html = await (await app.request("/patients/new")).text();

    expect(html).toContain('aria-describedby="name-help"');
    expect(html).toContain("관리할 에이전트 이름을 입력합니다. (필수)");
    expect(html).toContain('aria-describedby="symptom-help"');
  });

  it("shows prescription help and a severity badge on the detail page", async () => {
    const { app } = makeApp();
    const location = await acceptedPatient(app);

    const html = await (await app.request(location)).text();

    expect(html).toContain('aria-describedby="content-help"');
    expect(html).toContain('class="severity severity-medium"');
    expect(html).toContain("<time datetime=");
  });

  it("serves style.css with the clinic teal primary tokens", async () => {
    const { app } = makeApp();

    const res = await app.request("/style.css");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/css");
    const css = await res.text();
    expect(css).toContain("--pico-primary-background: #0f766e");
    expect(css).toContain(".logo-mark");
    expect(css).toContain(".prescription-item");
  });

  it("shows the care-flow steps as an ordered list in the empty state", async () => {
    const { app } = makeApp();

    const html = await (await app.request("/")).text();

    expect(html).toContain("<ol>");
    expect(html).toContain("<li>환자 접수하기</li>");
    expect(html).toContain("<li>상세 페이지에서 증상 확인하기</li>");
    expect(html).toContain("<li>처방(컨텍스트 주입) 기록하기</li>");
  });

  it("wraps the patient table in a scroll container", async () => {
    const { app } = makeApp();
    await acceptedPatient(app);

    const html = await (await app.request("/")).text();

    expect(html).toContain('<div class="table-scroll">');
  });

  it("groups intake fields in fieldsets", async () => {
    const { app } = makeApp();

    const html = await (await app.request("/patients/new")).text();

    expect(html).toContain("<legend>환자 정보</legend>");
    expect(html).toContain("<legend>증상·심각도</legend>");
  });

  it("renders prescription history items as timeline entries", async () => {
    const { app } = makeApp();
    const location = await acceptedPatient(app);
    await postPrescription(app, 1, "타임라인 처방 내용");

    const html = await (await app.request(location)).text();

    expect(html).toContain('class="prescription-item"');
    expect(html).toContain("타임라인 처방 내용");
  });
});
