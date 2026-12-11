import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import {
  authEnabled,
  clearSessionCookieHeader,
  createSessionToken,
  currentSessionUser,
  sessionCookieHeader,
  verifyGoogleIdToken,
  type AuthConfig,
} from "../auth.ts";
import {
  getPatientById,
  insertPatient,
  insertPrescription,
  listPrescriptions,
} from "../db.ts";
import { isSymptomId } from "../symptoms.ts";
import { notFoundPage } from "../views/not-found.ts";
import { intakeFormPage, type IntakeFormValues } from "../views/patient-form.ts";
import { loginPage } from "../views/login.ts";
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

export function createPagesRoute(db: DatabaseSync, auth: AuthConfig = {}): Hono {
  const pagesRoute = new Hono();

  const userEmailOf = (c: Context): string | undefined =>
    currentSessionUser(c.req.header("cookie"), auth)?.email;

  pagesRoute.get("/login", (c) => {
    if (!authEnabled(auth)) {
      return c.html(loginPage(undefined, userEmailOf(c)), 503);
    }
    return c.html(loginPage(auth.googleClientId, userEmailOf(c)));
  });

  pagesRoute.post("/auth/google", async (c) => {
    if (!authEnabled(auth) || !auth.sessionSecret) {
      return c.json(
        {
          success: false,
          error: {
            code: "LOGIN_NOT_CONFIGURED",
            message: "구글 로그인이 설정되지 않았습니다.",
          },
        },
        503,
      );
    }

    let credential: unknown;
    try {
      const body: unknown = await c.req.json();
      credential =
        typeof body === "object" && body !== null
          ? (body as { credential?: unknown }).credential
          : undefined;
    } catch {
      credential = undefined;
    }
    if (typeof credential !== "string" || credential === "") {
      return c.json(
        {
          success: false,
          error: {
            code: "INVALID_REQUEST",
            message: "credential이 필요합니다.",
          },
        },
        400,
      );
    }

    const user = await verifyGoogleIdToken(credential, auth);
    if (user === undefined) {
      return c.json(
        {
          success: false,
          error: {
            code: "INVALID_GOOGLE_TOKEN",
            message: "구글 토큰 검증에 실패했습니다.",
          },
        },
        401,
      );
    }

    c.header("Set-Cookie", sessionCookieHeader(createSessionToken(user, auth.sessionSecret)));
    return c.json({ success: true, data: { email: user.email } });
  });

  pagesRoute.post("/auth/logout", (c) => {
    c.header("Set-Cookie", clearSessionCookieHeader());
    return c.redirect("/login", 302);
  });

  pagesRoute.get("/patients/new", (c) => c.html(intakeFormPage({ userEmail: userEmailOf(c) })));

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
      return c.html(intakeFormPage({ error, values, userEmail: userEmailOf(c) }), 400);
    }

    if (!isSymptomId(values.symptom) || !isPatientSeverity(values.severity)) {
      return c.html(intakeFormPage({ error: "입력값을 확인해 주세요.", values, userEmail: userEmailOf(c) }), 400);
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
      return c.html(notFoundPage(userEmailOf(c)), 404);
    }

    const patient = getPatientById(db, id);
    if (patient === undefined) {
      return c.html(notFoundPage(userEmailOf(c)), 404);
    }

    return c.html(
      patientDetailPage(patient, {
        prescriptions: listPrescriptions(db, id),
        userEmail: userEmailOf(c),
      }),
    );
  });

  pagesRoute.post("/patients/:id/prescriptions", async (c) => {
    const id = parsePatientId(c.req.param("id"));
    if (id === undefined) {
      return c.html(notFoundPage(userEmailOf(c)), 404);
    }

    const patient = getPatientById(db, id);
    if (patient === undefined) {
      return c.html(notFoundPage(userEmailOf(c)), 404);
    }

    const body = await c.req.parseBody();
    const content = textField(body, "content");

    if (content === "") {
      return c.html(
        patientDetailPage(patient, {
          prescriptions: listPrescriptions(db, id),
          error: "처방 내용을 입력해 주세요.",
          content,
          userEmail: userEmailOf(c),
        }),
        400,
      );
    }

    insertPrescription(db, id, content, new Date().toISOString());

    return c.redirect(`/patients/${id}`, 302);
  });

  return pagesRoute;
}
