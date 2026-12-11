import type { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";
import {
  getPatientById,
  insertPatient,
  insertPrescription,
  listPrescriptions,
} from "../db.ts";
import { isSymptomId } from "../symptoms.ts";
import { notFoundPage } from "../views/not-found.ts";
import { intakeFormPage, type IntakeFormValues } from "../views/patient-form.ts";
import { patientDetailPage } from "../views/patient-detail.ts";
import { isPatientSeverity } from "./patients.ts";

function textField(body: Record<string, string | File>, name: string): string {
  const value = body[name];
  return typeof value === "string" ? value.trim() : "";
}

export function parsePatientId(raw: string): number | undefined {
  if (!/^\d+$/.test(raw)) {
    return undefined;
  }
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export function validateIntakeForm(values: IntakeFormValues): string | undefined {
  if (values.name === "") {
    return "이름을 입력해 주세요.";
  }
  if (values.model === "") {
    return "모델명을 입력해 주세요.";
  }
  if (!isSymptomId(values.symptom)) {
    return "증상을 선택해 주세요.";
  }
  if (!isPatientSeverity(values.severity)) {
    return "심각도를 선택해 주세요.";
  }
  return undefined;
}

export function createPagesRoute(db: DatabaseSync): Hono {
  const pagesRoute = new Hono();

  pagesRoute.get("/patients/new", (c) => c.html(intakeFormPage()));

  pagesRoute.post("/patients", async (c) => {
    const body = await c.req.parseBody();
    const values: IntakeFormValues = {
      name: textField(body, "name"),
      model: textField(body, "model"),
      symptom: textField(body, "symptom"),
      severity: textField(body, "severity"),
    };

    const error = validateIntakeForm(values);
    if (error !== undefined) {
      return c.html(intakeFormPage({ error, values }), 400);
    }

    if (!isSymptomId(values.symptom) || !isPatientSeverity(values.severity)) {
      return c.html(intakeFormPage({ error: "입력값을 확인해 주세요.", values }), 400);
    }

    const id = insertPatient(db, {
      name: values.name,
      model: values.model,
      symptom: values.symptom,
      severity: values.severity,
      createdAt: new Date().toISOString(),
    });

    return c.redirect(`/patients/${id}`, 302);
  });

  pagesRoute.get("/patients/:id", (c) => {
    const id = parsePatientId(c.req.param("id"));
    if (id === undefined) {
      return c.html(notFoundPage(), 404);
    }

    const patient = getPatientById(db, id);
    if (patient === undefined) {
      return c.html(notFoundPage(), 404);
    }

    return c.html(
      patientDetailPage(patient, {
        prescriptions: listPrescriptions(db, id),
      }),
    );
  });

  pagesRoute.post("/patients/:id/prescriptions", async (c) => {
    const id = parsePatientId(c.req.param("id"));
    if (id === undefined) {
      return c.html(notFoundPage(), 404);
    }

    const patient = getPatientById(db, id);
    if (patient === undefined) {
      return c.html(notFoundPage(), 404);
    }

    const body = await c.req.parseBody();
    const content = textField(body, "content");

    if (content === "") {
      return c.html(
        patientDetailPage(patient, {
          prescriptions: listPrescriptions(db, id),
          error: "처방 내용을 입력해 주세요.",
          content,
        }),
        400,
      );
    }

    insertPrescription(db, id, content, new Date().toISOString());

    return c.redirect(`/patients/${id}`, 302);
  });

  return pagesRoute;
}
