import { Hono } from "hono";

export const SEVERITIES = ["critical", "high", "medium", "low"] as const;

export type PatientSeverity = (typeof SEVERITIES)[number];

export type Patient = {
  id: number;
  name: string;
  model: string;
  symptom: string;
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

// Phase 1에는 DB가 없으므로 빈 목록을 반환한다.
// Phase 3에서 이 배열을 node:sqlite 조회 결과로 교체한다.
const patients: Patient[] = [];

export const patientsRoute = new Hono();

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
    data: { patients: filterPatientsBySeverity(patients, severity) },
  });
});
