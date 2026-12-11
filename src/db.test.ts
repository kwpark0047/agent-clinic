import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  initDatabase,
  insertPatient,
  insertPrescription,
  listPatients,
  listPrescriptions,
  type NewPatient,
} from "./db.ts";

const newPatient: NewPatient = {
  name: "critical-agent",
  model: "model-a",
  symptom: "hallucination",
  severity: "critical",
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("initDatabase", () => {
  it("creates the patients and prescriptions tables", () => {
    const db = initDatabase(":memory:");

    const rows = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as unknown as { name: string }[];
    const names = rows.map((row) => row.name);

    expect(names).toContain("patients");
    expect(names).toContain("prescriptions");
    db.close();
  });
});

describe("insertPatient / listPatients", () => {
  it("inserts a patient and lists it with createdAt mapped", () => {
    const db = initDatabase(":memory:");

    const id = insertPatient(db, newPatient);
    const listed = listPatients(db);

    expect(id).toBe(1);
    expect(listed).toEqual([{ id: 1, ...newPatient }]);
    db.close();
  });

  it("keeps rows after closing and reopening a temp file database", () => {
    const dir = mkdtempSync(join(tmpdir(), "agent-clinic-test-"));
    const path = join(dir, "clinic.db");

    try {
      const first = initDatabase(path);
      insertPatient(first, newPatient);
      insertPrescription(first, 1, "첫 번째 처방", "2026-01-02T00:00:00.000Z");
      insertPrescription(first, 1, "두 번째 처방", "2026-01-03T00:00:00.000Z");
      first.close();

      const second = initDatabase(path);
      expect(listPatients(second)).toEqual([{ id: 1, ...newPatient }]);
      expect(listPrescriptions(second, 1)).toEqual([
        {
          id: 2,
          patientId: 1,
          content: "두 번째 처방",
          createdAt: "2026-01-03T00:00:00.000Z",
        },
        {
          id: 1,
          patientId: 1,
          content: "첫 번째 처방",
          createdAt: "2026-01-02T00:00:00.000Z",
        },
      ]);
      second.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
