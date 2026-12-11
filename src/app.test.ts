import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { initDatabase, insertPatient } from "./db.ts";
import { filterPatientsBySeverity, type Patient } from "./routes/patients.ts";

let db: ReturnType<typeof initDatabase>;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = initDatabase(":memory:");
  app = createApp(db);
});

const patients: Patient[] = [
  {
    id: 1,
    name: "critical-agent",
    model: "model-a",
    symptom: "hallucination",
    severity: "critical",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: 2,
    name: "medium-agent",
    model: "model-b",
    symptom: "context-rot",
    severity: "medium",
    createdAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: 3,
    name: "low-agent",
    model: "model-c",
    symptom: "memory-loss",
    severity: "low",
    createdAt: "2026-01-03T00:00:00.000Z",
  },
];

describe("GET /api/patients", () => {
  it("returns the empty patient list contract", async () => {
    const res = await app.request("/api/patients");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    await expect(res.json()).resolves.toEqual({
      success: true,
      data: { patients: [] },
    });
  });
});

describe("GET /api/patients severity filter", () => {
  it("accepts a valid severity", async () => {
    const res = await app.request("/api/patients?severity=critical");

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      success: true,
      data: { patients: [] },
    });
  });

  it("treats an empty severity as omitted", async () => {
    const res = await app.request("/api/patients?severity=");

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      success: true,
      data: { patients: [] },
    });
  });

  it.each(["unknown", "Critical"])(
    "rejects invalid severity %s",
    async (severity) => {
      const res = await app.request(
        `/api/patients?severity=${encodeURIComponent(severity)}`,
      );

      expect(res.status).toBe(400);
      expect(res.headers.get("content-type")).toContain("application/json");
      await expect(res.json()).resolves.toEqual({
        success: false,
        error: {
          code: "INVALID_SEVERITY",
          message: "severity must be one of: critical, high, medium, low",
        },
      });
    },
  );
});

describe("filterPatientsBySeverity", () => {
  it("returns all patients when severity is omitted", () => {
    expect(filterPatientsBySeverity(patients, undefined)).toEqual(patients);
  });

  it("returns only patients matching the requested severity", () => {
    expect(filterPatientsBySeverity(patients, "critical")).toEqual([
      patients[0],
    ]);
    expect(filterPatientsBySeverity(patients, "low")).toEqual([patients[2]]);
  });

  it("returns an empty array when no patient matches", () => {
    expect(filterPatientsBySeverity(patients, "high")).toEqual([]);
  });
});

describe("GET /", () => {
  it("renders the home page with the local Pico CSS link", async () => {
    const res = await app.request("/");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");

    const html = await res.text();
    expect(html).toContain('<html lang="ko">');
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toContain("<title>Agent Clinic</title>");
    expect(html).toContain('href="/pico.min.css"');
    expect(html).toContain("아직 등록된 환자가 없습니다.");
  });
});

describe("GET /pico.min.css", () => {
  it("serves the local Pico CSS asset", async () => {
    const res = await app.request("/pico.min.css");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/css");
    await expect(res.text()).resolves.toContain("--pico-");
  });
});

describe("공통 레이아웃 푸터", () => {
  it("renders the footer on the home page", async () => {
    const res = await app.request("/");

    expect(res.status).toBe(200);
    await expect(res.text()).resolves.toContain(
      '<footer class="container site-footer"><p>Agent Clinic — AI 에이전트를 위한 진료 기록장</p></footer>',
    );
  });
});

describe("없는 경로 (404)", () => {
  it("returns the HTML 404 page for an unknown page path", async () => {
    const res = await app.request("/no-such-page");

    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("text/html");

    const html = await res.text();
    expect(html).toContain("<title>404 | Agent Clinic</title>");
    expect(html).toContain("페이지를 찾을 수 없습니다.");
    expect(html).toContain('<a href="/">홈으로 돌아가기</a>');
    expect(html).toContain("AI 에이전트를 위한 진료 기록장");
  });

  it("returns the HTML 404 page for an unknown API path", async () => {
    const res = await app.request("/api/unknown");

    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("text/html");
    await expect(res.text()).resolves.toContain("페이지를 찾을 수 없습니다.");
  });
});

describe("GET /api/patients with DB rows", () => {
  it("returns inserted patients and applies the severity filter", async () => {
    const id = insertPatient(db, {
      name: "critical-agent",
      model: "model-a",
      symptom: "hallucination",
      severity: "critical",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    insertPatient(db, {
      name: "low-agent",
      model: "model-c",
      symptom: "memory-loss",
      severity: "low",
      createdAt: "2026-01-03T00:00:00.000Z",
    });

    const all = await app.request("/api/patients");
    expect(all.status).toBe(200);
    const allBody = (await all.json()) as {
      data: { patients: { id: number; name: string }[] };
    };
    expect(allBody.data.patients.map((patient) => patient.id)).toEqual([
      id,
      id + 1,
    ]);

    const filtered = await app.request("/api/patients?severity=critical");
    expect(filtered.status).toBe(200);
    const filteredBody = (await filtered.json()) as {
      data: { patients: { name: string; severity: string }[] };
    };
    expect(filteredBody.data.patients).toEqual([
      expect.objectContaining({ name: "critical-agent", severity: "critical" }),
    ]);
  });
});
