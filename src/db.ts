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
