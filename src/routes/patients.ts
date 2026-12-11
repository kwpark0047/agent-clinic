import type { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";
import { listPatients } from "../db.ts";
import type { SymptomId } from "../symptoms.ts";

export const SEVERITIES = ["critical", "high", "medium", "low"] as const;

export type PatientSeverity = (typeof SEVERITIES)[number];

export const SEVERITY_LABELS: Record<PatientSeverity, string> = {
  critical: "심각",
  high: "높음",
  medium: "보통",
  low: "낮음",
};

export type Patient = {
  id: number;
  name: string;
  model: string;
  symptom: SymptomId;
  severity: PatientSeverity;
  createdAt: string;
};

export function isPatientSeverity(value: string): value is PatientSeverity {
  return SEVERITIES.some((severity) => severity === value);
}

export function filterPatientsBySeverity(
  patients: readonly Patient[],
  severity: PatientSeverity | undefined,
): Patient[] {
  if (severity === undefined) {
    return [...patients];
  }

  return patients.filter((patient) => patient.severity === severity);
}

export function createPatientsRoute(db: DatabaseSync): Hono {
  const patientsRoute = new Hono();

  patientsRoute.get("/", (c) => {
    const requestedSeverity = c.req.query("severity");
    const severity = requestedSeverity === "" ? undefined : requestedSeverity;

    if (severity !== undefined && !isPatientSeverity(severity)) {
      return c.json(
        {
          success: false,
          error: {
            code: "INVALID_SEVERITY",
            message: `severity must be one of: ${SEVERITIES.join(", ")}`,
          },
        },
        400,
      );
    }

    return c.json({
      success: true,
      data: { patients: filterPatientsBySeverity(listPatients(db), severity) },
    });
  });

  return patientsRoute;
}
