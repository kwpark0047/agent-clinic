import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  deleteUserById,
  getUserById,
  initDatabase,
  insertPatient,
  insertPrescription,
  listPatients,
  listPrescriptions,
  createUserByEmail,
  getUserByEmail,
  touchLastLogin,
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
    expect(names).toContain("users");
    db.close();
  });
});

describe("users (email signup)", () => {
  const input = {
    email: "first@example.com",
    passwordHash: "hash-1",
    passwordSalt: "salt-1",
  };

  it("creates a user and rejects a duplicate email", () => {
    const db = initDatabase(":memory:");

    const created = createUserByEmail(db, input, "2026-01-01T00:00:00.000Z");
    expect(created).toEqual({
      id: 1,
      email: "first@example.com",
      passwordHash: "hash-1",
      passwordSalt: "salt-1",
      name: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      lastLoginAt: "2026-01-01T00:00:00.000Z",
    });
    expect(
      createUserByEmail(
        db,
        { ...input, passwordHash: "hash-2" },
        "2026-01-02T00:00:00.000Z",
      ),
    ).toBeUndefined();
    expect(getUserByEmail(db, "first@example.com")).toEqual(created);
    expect(getUserById(db, 1)).toEqual(created);
    db.close();
  });

  it("touchLastLogin updates only lastLoginAt", () => {
    const db = initDatabase(":memory:");
    const created = createUserByEmail(
      db,
      { ...input, email: "second@example.com" },
      "2026-01-01T00:00:00.000Z",
    );
    touchLastLogin(db, created!.id, "2026-01-03T00:00:00.000Z");

    expect(getUserById(db, created!.id)).toEqual({
      ...created,
      lastLoginAt: "2026-01-03T00:00:00.000Z",
    });
    db.close();
  });

  it("deletes a user by id exactly once", () => {
    const db = initDatabase(":memory:");
    const created = createUserByEmail(
      db,
      { ...input, email: "third@example.com" },
      "2026-01-01T00:00:00.000Z",
    );

    expect(deleteUserById(db, created!.id)).toBe(true);
    expect(getUserById(db, created!.id)).toBeUndefined();
    expect(deleteUserById(db, created!.id)).toBe(false);
    db.close();
  });

  it("rebuilds a legacy google users table when opening the database", () => {
    const dir = mkdtempSync(join(tmpdir(), "agent-clinic-test-"));
    const path = join(dir, "legacy.db");
    try {
      const legacy = new DatabaseSync(path);
      legacy.exec(
        "CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, google_sub TEXT NOT NULL UNIQUE, email TEXT NOT NULL, name TEXT, picture TEXT, created_at TEXT NOT NULL, last_login_at TEXT NOT NULL);",
      );
      legacy
        .prepare(
          "INSERT INTO users (google_sub, email, name, picture, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .run(
          "sub-1",
          "old@example.com",
          "옛 사용자",
          "https://example.com/p.jpg",
          "2026-01-01T00:00:00.000Z",
          "2026-01-01T00:00:00.000Z",
        );
      legacy.close();

      const migrated = initDatabase(path);
      expect(getUserByEmail(migrated, "old@example.com")).toEqual({
        id: 1,
        email: "old@example.com",
        passwordHash: null,
        passwordSalt: null,
        name: "옛 사용자",
        createdAt: "2026-01-01T00:00:00.000Z",
        lastLoginAt: "2026-01-01T00:00:00.000Z",
      });
      migrated.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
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
