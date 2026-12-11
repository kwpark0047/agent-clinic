import { describe, expect, it } from "vitest";
import { app } from "./app.ts";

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
