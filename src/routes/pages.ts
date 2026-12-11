import type { DatabaseSync } from "node:sqlite";
import { Hono, type Context } from "hono";
import {
  authEnabled,
  clearSessionCookieHeader,
  createPasswordCredentials,
  createSessionToken,
  currentSessionUser,
  sessionCookieHeader,
  verifyPassword,
  type AuthConfig,
} from "../auth.ts";
import {
  createUserByEmail,
  deleteUserById,
  getUserByEmail,
  getUserById,
  getPatientById,
  insertPatient,
  insertPrescription,
  listPrescriptions,
  touchLastLogin,
} from "../db.ts";
import { isSymptomId } from "../symptoms.ts";
import { accountPage } from "../views/account.ts";
import { notFoundPage } from "../views/not-found.ts";
import { intakeFormPage, type IntakeFormValues } from "../views/patient-form.ts";
import { loginPage } from "../views/login.ts";
import { patientDetailPage } from "../views/patient-detail.ts";
import { signupPage } from "../views/signup.ts";
import type { LayoutUser } from "../views/layout.ts";
import { isPatientSeverity } from "./patients.ts";

function textField(body: Record<string, string | File>, name: string): string {
  const value = body[name];
  return typeof value === "string" ? value.trim() : "";
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function rawField(body: Record<string, string | File>, name: string): string {
  const value = body[name];
  return typeof value === "string" ? value : "";
}

function emailField(body: Record<string, string | File>): string {
  return rawField(body, "email").trim().toLowerCase();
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

  const userOf = (c: Context): LayoutUser | undefined => {
    if (!authEnabled(auth)) {
      return undefined;
    }
    const session = currentSessionUser(c.req.header("cookie"), auth);
    if (session?.userId === undefined) {
      return undefined;
    }
    const account = getUserById(db, session.userId);
    if (account === undefined) {
      return undefined;
    }
    return {
      email: account.email,
      ...(account.name !== null ? { name: account.name } : {}),
    };
  };

  pagesRoute.get("/login", (c) => {
    return c.html(loginPage({ user: userOf(c) }));
  });

  pagesRoute.get("/signup", (c) => {
    return c.html(signupPage({ user: userOf(c) }));
  });

  pagesRoute.post("/auth/signup", async (c) => {
    const body = await c.req.parseBody();
    const email = emailField(body);
    const password = rawField(body, "password");

    if (!authEnabled(auth) || !auth.sessionSecret) {
      return c.html(
        signupPage({
          email,
          error: "로그인이 설정되지 않았습니다.",
          user: userOf(c),
        }),
        503,
      );
    }
    if (!EMAIL_PATTERN.test(email)) {
      return c.html(
        signupPage({
          email,
          error: "이메일 형식이 올바르지 않습니다.",
          user: userOf(c),
        }),
        400,
      );
    }
    if (password.length < 8) {
      return c.html(
        signupPage({
          email,
          error: "비밀번호는 8자 이상이어야 합니다.",
          user: userOf(c),
        }),
        400,
      );
    }

    const credentials = createPasswordCredentials(password);
    const account = createUserByEmail(
      db,
      {
        email,
        passwordHash: credentials.hash,
        passwordSalt: credentials.salt,
      },
      new Date().toISOString(),
    );
    if (account === undefined) {
      return c.html(
        signupPage({
          email,
          error: "이미 가입된 이메일입니다.",
          user: userOf(c),
        }),
        400,
      );
    }

    c.header(
      "Set-Cookie",
      sessionCookieHeader(
        createSessionToken(account.id, account.email, auth.sessionSecret),
      ),
    );
    return c.redirect("/account", 302);
  });

  pagesRoute.post("/auth/login", async (c) => {
    const body = await c.req.parseBody();
    const email = emailField(body);
    const password = rawField(body, "password");

    if (!authEnabled(auth) || !auth.sessionSecret) {
      return c.html(
        loginPage({
          email,
          error: "로그인이 설정되지 않았습니다.",
          user: userOf(c),
        }),
        503,
      );
    }

    const account = getUserByEmail(db, email);
    if (
      account === undefined ||
      !verifyPassword(password, account.passwordSalt, account.passwordHash)
    ) {
      return c.html(
        loginPage({
          email,
          error: "이메일 또는 비밀번호가 올바르지 않습니다.",
          user: userOf(c),
        }),
        401,
      );
    }

    touchLastLogin(db, account.id, new Date().toISOString());
    c.header(
      "Set-Cookie",
      sessionCookieHeader(
        createSessionToken(account.id, account.email, auth.sessionSecret),
      ),
    );
    return c.redirect("/", 302);
  });

  pagesRoute.post("/auth/logout", (c) => {
    c.header("Set-Cookie", clearSessionCookieHeader());
    return c.redirect("/login", 302);
  });

  pagesRoute.get("/account", (c) => {
    if (!authEnabled(auth)) {
      return c.html(loginPage({ user: userOf(c) }), 503);
    }
    const session = currentSessionUser(c.req.header("cookie"), auth);
    const account =
      session?.userId === undefined ? undefined : getUserById(db, session.userId);
    if (account === undefined) {
      return c.redirect("/login", 302);
    }
    return c.html(accountPage(account, userOf(c)));
  });

  pagesRoute.post("/account/delete", async (c) => {
    if (!authEnabled(auth)) {
      return c.html(loginPage({ user: userOf(c) }), 503);
    }
    const session = currentSessionUser(c.req.header("cookie"), auth);
    const account =
      session?.userId === undefined ? undefined : getUserById(db, session.userId);
    if (account === undefined) {
      return c.redirect("/login", 302);
    }
    const body = await c.req.parseBody();
    const password = rawField(body, "password");
    if (!verifyPassword(password, account.passwordSalt, account.passwordHash)) {
      return c.html(
        accountPage(account, userOf(c), "비밀번호가 올바르지 않습니다."),
        400,
      );
    }
    deleteUserById(db, account.id);
    c.header("Set-Cookie", clearSessionCookieHeader());
    return c.redirect("/login", 302);
  });

  pagesRoute.get("/patients/new", (c) => c.html(intakeFormPage({ user: userOf(c) })));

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
      return c.html(intakeFormPage({ error, values, user: userOf(c) }), 400);
    }

    if (!isSymptomId(values.symptom) || !isPatientSeverity(values.severity)) {
      return c.html(intakeFormPage({ error: "입력값을 확인해 주세요.", values, user: userOf(c) }), 400);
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
      return c.html(notFoundPage(userOf(c)), 404);
    }

    const patient = getPatientById(db, id);
    if (patient === undefined) {
      return c.html(notFoundPage(userOf(c)), 404);
    }

    return c.html(
      patientDetailPage(patient, {
        prescriptions: listPrescriptions(db, id),
        user: userOf(c),
      }),
    );
  });

  pagesRoute.post("/patients/:id/prescriptions", async (c) => {
    const id = parsePatientId(c.req.param("id"));
    if (id === undefined) {
      return c.html(notFoundPage(userOf(c)), 404);
    }

    const patient = getPatientById(db, id);
    if (patient === undefined) {
      return c.html(notFoundPage(userOf(c)), 404);
    }

    const body = await c.req.parseBody();
    const content = textField(body, "content");

    if (content === "") {
      return c.html(
        patientDetailPage(patient, {
          prescriptions: listPrescriptions(db, id),
          error: "처방 내용을 입력해 주세요.",
          content,
          user: userOf(c),
        }),
        400,
      );
    }

    insertPrescription(db, id, content, new Date().toISOString());

    return c.redirect(`/patients/${id}`, 302);
  });

  return pagesRoute;
}
