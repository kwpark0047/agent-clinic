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
  google_sub TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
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
  return db;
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
  googleSub: string;
  email: string;
  name: string | null;
  picture: string | null;
  createdAt: string;
  lastLoginAt: string;
};

export type GoogleUserProfile = {
  sub: string;
  email: string;
  name?: string | null;
  picture?: string | null;
};

type UserRow = {
  id: number;
  google_sub: string;
  email: string;
  name: string | null;
  picture: string | null;
  created_at: string;
  last_login_at: string;
};

const USER_COLUMNS =
  "id, google_sub, email, name, picture, created_at, last_login_at";

function toDbUser(row: UserRow): DbUser {
  return {
    id: row.id,
    googleSub: row.google_sub,
    email: row.email,
    name: row.name,
    picture: row.picture,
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

function getUserByGoogleSub(
  db: DatabaseSync,
  googleSub: string,
): DbUser | undefined {
  const row = db
    .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE google_sub = ?`)
    .get(googleSub) as unknown as UserRow | undefined;

  return row === undefined ? undefined : toDbUser(row);
}

/**
 * 구글 프로필로 사용자를 등록(회원가입)하거나 갱신한다.
 * 처음이면 INSERT하고 isNewUser=true, 재로그인이면 프로필과 last_login_at만 갱신한다.
 */
export function upsertUserByGoogleProfile(
  db: DatabaseSync,
  profile: GoogleUserProfile,
  nowIso: string,
): { user: DbUser; isNewUser: boolean } {
  const name = profile.name ?? null;
  const picture = profile.picture ?? null;
  const existing = getUserByGoogleSub(db, profile.sub);

  if (existing === undefined) {
    db.prepare(
      "INSERT INTO users (google_sub, email, name, picture, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(profile.sub, profile.email, name, picture, nowIso, nowIso);

    const user = getUserByGoogleSub(db, profile.sub);
    if (user === undefined) {
      throw new Error("failed to create user");
    }
    return { user, isNewUser: true };
  }

  db.prepare(
    "UPDATE users SET email = ?, name = ?, picture = ?, last_login_at = ? WHERE id = ?",
  ).run(profile.email, name, picture, nowIso, existing.id);

  const user = getUserById(db, existing.id);
  if (user === undefined) {
    throw new Error("failed to update user");
  }
  return { user, isNewUser: false };
}

export function deleteUserById(db: DatabaseSync, id: number): boolean {
  const result = db.prepare("DELETE FROM users WHERE id = ?").run(id);
  return result.changes > 0;
}
