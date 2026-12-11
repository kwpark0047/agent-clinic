import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Patient, PatientSeverity } from "./routes/patients.ts";
import type { SymptomId } from "./symptoms.ts";

export const DEFAULT_DB_PATH = "data/clinic.db";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  model TEXT NOT NULL,
  symptom TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS prescriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  password_salt TEXT,
  name TEXT,
  created_at TEXT NOT NULL,
  last_login_at TEXT NOT NULL
);
`;

export function initDatabase(path: string = DEFAULT_DB_PATH): DatabaseSync {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }

  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  ensureUsersSchema(db);
  return db;
}

/**
 * Phase 13(구글) users 스키마를 Phase 14(이메일·비밀번호) 스키마로 재구축한다.
 * 실제 구글 등록자는 없으므로 기존 행은 비밀번호가 없는 휴면 계정으로 이관한다.
 */
function ensureUsersSchema(db: DatabaseSync): void {
  const rows = db.prepare("PRAGMA table_info(users)").all() as unknown as {
    name: string;
  }[];
  const columns = rows.map((row) => row.name);
  if (!columns.includes("google_sub") || columns.includes("password_hash")) {
    return;
  }

  db.exec(`
CREATE TABLE users_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  password_salt TEXT,
  name TEXT,
  created_at TEXT NOT NULL,
  last_login_at TEXT NOT NULL
);
INSERT OR IGNORE INTO users_new (id, email, name, created_at, last_login_at)
  SELECT id, email, name, created_at, last_login_at FROM users;
DROP TABLE users;
ALTER TABLE users_new RENAME TO users;
`);
}

export type NewPatient = Omit<Patient, "id">;

export function insertPatient(db: DatabaseSync, patient: NewPatient): number {
  const result = db
    .prepare(
      "INSERT INTO patients (name, model, symptom, severity, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(
      patient.name,
      patient.model,
      patient.symptom,
      patient.severity,
      patient.createdAt,
    );

  return Number(result.lastInsertRowid);
}

type PatientRow = {
  id: number;
  name: string;
  model: string;
  symptom: SymptomId;
  severity: PatientSeverity;
  created_at: string;
};

function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    name: row.name,
    model: row.model,
    symptom: row.symptom,
    severity: row.severity,
    createdAt: row.created_at,
  };
}

export function listPatients(db: DatabaseSync): Patient[] {
  const rows = db
    .prepare(
      "SELECT id, name, model, symptom, severity, created_at FROM patients ORDER BY id ASC",
    )
    .all() as unknown as PatientRow[];

  return rows.map(toPatient);
}

export function getPatientById(db: DatabaseSync, id: number): Patient | undefined {
  const row = db
    .prepare(
      "SELECT id, name, model, symptom, severity, created_at FROM patients WHERE id = ?",
    )
    .get(id) as unknown as PatientRow | undefined;

  return row === undefined ? undefined : toPatient(row);
}

export type Prescription = {
  id: number;
  patientId: number;
  content: string;
  createdAt: string;
};

type PrescriptionRow = {
  id: number;
  patient_id: number;
  content: string;
  created_at: string;
};

function toPrescription(row: PrescriptionRow): Prescription {
  return {
    id: row.id,
    patientId: row.patient_id,
    content: row.content,
    createdAt: row.created_at,
  };
}

export function insertPrescription(
  db: DatabaseSync,
  patientId: number,
  content: string,
  createdAt: string,
): number {
  const result = db
    .prepare(
      "INSERT INTO prescriptions (patient_id, content, created_at) VALUES (?, ?, ?)",
    )
    .run(patientId, content, createdAt);

  return Number(result.lastInsertRowid);
}

export function listPrescriptions(
  db: DatabaseSync,
  patientId: number,
): Prescription[] {
  const rows = db
    .prepare(
      "SELECT id, patient_id, content, created_at FROM prescriptions WHERE patient_id = ? ORDER BY id DESC",
    )
    .all(patientId) as unknown as PrescriptionRow[];

  return rows.map(toPrescription);
}

export type DbUser = {
  id: number;
  email: string;
  passwordHash: string | null;
  passwordSalt: string | null;
  name: string | null;
  createdAt: string;
  lastLoginAt: string;
};

export type NewUser = {
  email: string;
  passwordHash: string;
  passwordSalt: string;
  name?: string | null;
};

type UserRow = {
  id: number;
  email: string;
  password_hash: string | null;
  password_salt: string | null;
  name: string | null;
  created_at: string;
  last_login_at: string;
};

const USER_COLUMNS =
  "id, email, password_hash, password_salt, name, created_at, last_login_at";

function toDbUser(row: UserRow): DbUser {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    name: row.name,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export function getUserById(db: DatabaseSync, id: number): DbUser | undefined {
  const row = db
    .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`)
    .get(id) as unknown as UserRow | undefined;

  return row === undefined ? undefined : toDbUser(row);
}

export function getUserByEmail(
  db: DatabaseSync,
  email: string,
): DbUser | undefined {
  const row = db
    .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE email = ?`)
    .get(email) as unknown as UserRow | undefined;

  return row === undefined ? undefined : toDbUser(row);
}

/** 이메일 계정을 만든다. 이미 같은 이메일이 있으면 undefined를 반환한다. */
export function createUserByEmail(
  db: DatabaseSync,
  input: NewUser,
  nowIso: string,
): DbUser | undefined {
  if (getUserByEmail(db, input.email) !== undefined) {
    return undefined;
  }

  db.prepare(
    "INSERT INTO users (email, password_hash, password_salt, name, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(
    input.email,
    input.passwordHash,
    input.passwordSalt,
    input.name ?? null,
    nowIso,
    nowIso,
  );

  return getUserByEmail(db, input.email);
}

export function touchLastLogin(
  db: DatabaseSync,
  id: number,
  nowIso: string,
): void {
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(nowIso, id);
}

export function deleteUserById(db: DatabaseSync, id: number): boolean {
  const result = db.prepare("DELETE FROM users WHERE id = ?").run(id);
  return result.changes > 0;
}
