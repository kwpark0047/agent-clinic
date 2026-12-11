import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import {
  authEnabled,
  createPasswordCredentials,
  createSessionToken,
  readSessionUser,
  verifyPassword,
} from "./auth.ts";
import { createUserByEmail, getUserByEmail, initDatabase } from "./db.ts";

const SECRET = "test-session-secret";
const EMAIL = "user@example.com";
const PASSWORD = "password123";

type TestDb = ReturnType<typeof initDatabase>;
type TestApp = ReturnType<typeof createApp>;

function makeApp(auth: { sessionSecret?: string } = { sessionSecret: SECRET }) {
  const db = initDatabase(":memory:");
  return { db, app: createApp(db, auth) };
}

function postForm(
  app: TestApp,
  path: string,
  fields: Record<string, string>,
  cookie?: string,
) {
  return app.request(path, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      ...(cookie ? { cookie } : {}),
    },
    body: new URLSearchParams(fields).toString(),
  });
}

function cookieFrom(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

function seedUser(
  db: TestDb,
  email = EMAIL,
  password = PASSWORD,
  nowIso = "2026-01-01T00:00:00.000Z",
) {
  const { salt, hash } = createPasswordCredentials(password);
  const user = createUserByEmail(
    db,
    { email, passwordHash: hash, passwordSalt: salt },
    nowIso,
  );
  if (!user) throw new Error("seed user failed");
  return user;
}

describe("authEnabled", () => {
  it("is enabled only with a session secret", () => {
    expect(authEnabled({})).toBe(false);
    expect(authEnabled({ sessionSecret: SECRET })).toBe(true);
  });
});

describe("password credentials (scrypt)", () => {
  it("hashes the password and verifies it", () => {
    const { salt, hash } = createPasswordCredentials(PASSWORD);
    expect(hash).not.toBe(PASSWORD);
    expect(salt.length).toBeGreaterThan(0);
    expect(verifyPassword(PASSWORD, salt, hash)).toBe(true);
  });

  it("rejects a wrong password", () => {
    const { salt, hash } = createPasswordCredentials(PASSWORD);
    expect(verifyPassword("wrong-password", salt, hash)).toBe(false);
  });

  it("uses a different salt per credential", () => {
    const a = createPasswordCredentials(PASSWORD);
    const b = createPasswordCredentials(PASSWORD);
    expect(a.salt).not.toBe(b.salt);
  });

  it("rejects null salt or hash (dormant migrated rows)", () => {
    expect(verifyPassword(PASSWORD, null, "hash")).toBe(false);
    expect(verifyPassword(PASSWORD, "salt", null)).toBe(false);
    expect(verifyPassword(PASSWORD, null, null)).toBe(false);
  });
});

describe("session token", () => {
  it("roundtrips userId and email", () => {
    const token = createSessionToken(1, EMAIL, SECRET, 1000);
    expect(readSessionUser(`session=${token}`, SECRET, 1000)).toEqual({
      userId: 1,
      email: EMAIL,
    });
  });

  it("parses the session cookie among others", () => {
    const token = createSessionToken(2, EMAIL, SECRET, 1000);
    expect(
      readSessionUser(`theme=dark; session=${token}; other=x`, SECRET, 1000),
    ).toEqual({ userId: 2, email: EMAIL });
  });

  it("rejects a tampered token", () => {
    const token = createSessionToken(1, EMAIL, SECRET, 1000);
    const tampered = (token[0] === "A" ? "B" : "A") + token.slice(1);
    expect(readSessionUser(`session=${tampered}`, SECRET, 1000)).toBeUndefined();
  });

  it("rejects a token signed with a different secret", () => {
    const token = createSessionToken(1, EMAIL, SECRET, 1000);
    expect(
      readSessionUser(`session=${token}`, "another-secret", 1000),
    ).toBeUndefined();
  });

  it("rejects an expired token", () => {
    const token = createSessionToken(1, EMAIL, SECRET, 1000);
    expect(readSessionUser(`session=${token}`, SECRET, 1000 + 86401)).toBeUndefined();
  });

  it("rejects missing or garbage cookies", () => {
    expect(readSessionUser(undefined, SECRET, 1000)).toBeUndefined();
    expect(readSessionUser("session=garbage", SECRET, 1000)).toBeUndefined();
  });
});

describe("guard (enabled)", () => {
  it("redirects unauthenticated pages to /login", async () => {
    const { app } = makeApp();
    const res = await app.request("/");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("/login");
  });

  it("returns 401 JSON for unauthenticated API", async () => {
    const { app } = makeApp();
    const res = await app.request("/api/patients");
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toMatchObject({
      success: false,
      error: { code: "UNAUTHORIZED" },
    });
  });

  it("lets static assets through", async () => {
    const { app } = makeApp();
    const res = await app.request("/style.css");
    expect(res.status).toBe(200);
  });

  it("rejects a legacy google-era cookie without userId", async () => {
    const { app } = makeApp();
    const payload = Buffer.from(
      JSON.stringify({ sub: "g123", email: EMAIL, exp: 4102444800 }),
    ).toString("base64url");
    const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
    const res = await app.request("/", {
      headers: { cookie: `session=${payload}.${sig}` },
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("/login");
  });
});

describe("login and signup forms", () => {
  it("renders the login form", async () => {
    const { app } = makeApp();
    const res = await app.request("/login");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('action="/auth/login"');
    expect(html).toContain('type="email"');
    expect(html).toContain('type="password"');
    expect(html).toContain('href="/signup"');
  });

  it("renders the signup form", async () => {
    const { app } = makeApp();
    const res = await app.request("/signup");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('action="/auth/signup"');
    expect(html).toContain("비밀번호는 8자 이상");
    expect(html).toContain('href="/login"');
  });
});

describe("signup", () => {
  it("creates the account, logs in, and redirects to /account", async () => {
    const { db, app } = makeApp();
    const res = await postForm(app, "/auth/signup", {
      email: EMAIL,
      password: PASSWORD,
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/account");

    const cookie = cookieFrom(res);
    expect(cookie).toContain("session=");
    const account = await app.request("/account", { headers: { cookie } });
    expect(account.status).toBe(200);
    const html = await account.text();
    expect(html).toContain(EMAIL);
    expect(html).toContain("가입일");
    expect(html).toContain('class="account-withdrawal"');
    expect(html).toContain("<summary>회원 탈퇴</summary>");

    const css = await app.request("/style.css");
    await expect(css.text()).resolves.toContain(".account-withdrawal");

    const row = getUserByEmail(db, EMAIL);
    expect(row?.passwordHash).not.toBeNull();
    expect(row?.passwordHash).not.toBe(PASSWORD);
    expect(verifyPassword(PASSWORD, row?.passwordSalt ?? null, row?.passwordHash ?? null)).toBe(true);
  });

  it("rejects an invalid email and keeps the input", async () => {
    const { app } = makeApp();
    const res = await postForm(app, "/auth/signup", {
      email: "not-an-email",
      password: PASSWORD,
    });
    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).toContain("이메일 형식이 올바르지 않습니다.");
    expect(html).toContain('value="not-an-email"');
  });

  it("rejects a short password", async () => {
    const { app } = makeApp();
    const res = await postForm(app, "/auth/signup", {
      email: EMAIL,
      password: "short",
    });
    expect(res.status).toBe(400);
    await expect(res.text()).resolves.toContain(
      "비밀번호는 8자 이상이어야 합니다.",
    );
  });

  it("rejects a duplicate email", async () => {
    const { app } = makeApp();
    await postForm(app, "/auth/signup", { email: EMAIL, password: PASSWORD });
    const res = await postForm(app, "/auth/signup", {
      email: EMAIL,
      password: PASSWORD,
    });
    expect(res.status).toBe(400);
    await expect(res.text()).resolves.toContain("이미 가입된 이메일입니다.");
  });

  it("normalizes email case so login works with lowercase", async () => {
    const { app } = makeApp();
    await postForm(app, "/auth/signup", {
      email: "User@Example.COM",
      password: PASSWORD,
    });
    const res = await postForm(app, "/auth/login", {
      email: EMAIL,
      password: PASSWORD,
    });
    expect(res.status).toBe(302);
  });
});

describe("login", () => {
  it("logs in, updates lastLoginAt, and redirects to /", async () => {
    const { db, app } = makeApp();
    seedUser(db);
    const res = await postForm(app, "/auth/login", {
      email: EMAIL,
      password: PASSWORD,
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/");

    expect(
      (getUserByEmail(db, EMAIL)?.lastLoginAt ?? "") >
        "2026-01-01T00:00:00.000Z",
    ).toBe(true);

    const home = await app.request("/", {
      headers: { cookie: cookieFrom(res) },
    });
    expect(home.status).toBe(200);
    await expect(home.text()).resolves.toContain(EMAIL);
  });

  it("rejects a wrong password generically", async () => {
    const { db, app } = makeApp();
    seedUser(db);
    const res = await postForm(app, "/auth/login", {
      email: EMAIL,
      password: "wrong-password",
    });
    expect(res.status).toBe(401);
    await expect(res.text()).resolves.toContain(
      "이메일 또는 비밀번호가 올바르지 않습니다.",
    );
  });

  it("rejects an unknown email with the same message", async () => {
    const { app } = makeApp();
    const res = await postForm(app, "/auth/login", {
      email: "nobody@example.com",
      password: PASSWORD,
    });
    expect(res.status).toBe(401);
    await expect(res.text()).resolves.toContain(
      "이메일 또는 비밀번호가 올바르지 않습니다.",
    );
  });
});

describe("logout", () => {
  it("clears the session cookie and redirects to /login", async () => {
    const { app } = makeApp();
    const signup = await postForm(app, "/auth/signup", {
      email: EMAIL,
      password: PASSWORD,
    });
    const res = await postForm(app, "/auth/logout", {}, cookieFrom(signup));
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("/login");
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

describe("account deletion", () => {
  it("requires the current password and invalidates the old cookie", async () => {
    const { db, app } = makeApp();
    seedUser(db);
    const login = await postForm(app, "/auth/login", {
      email: EMAIL,
      password: PASSWORD,
    });
    const cookie = cookieFrom(login);

    const wrong = await postForm(
      app,
      "/account/delete",
      { password: "wrong-password" },
      cookie,
    );
    expect(wrong.status).toBe(400);
    const wrongHtml = await wrong.text();
    expect(wrongHtml).toContain("비밀번호가 올바르지 않습니다.");
    expect(wrongHtml).toContain('class="account-withdrawal" open');
    expect(getUserByEmail(db, EMAIL)).toBeDefined();

    const deleted = await postForm(
      app,
      "/account/delete",
      { password: PASSWORD },
      cookie,
    );
    expect(deleted.status).toBe(302);
    expect(getUserByEmail(db, EMAIL)).toBeUndefined();

    const reused = await app.request("/account", { headers: { cookie } });
    expect(reused.status).toBe(302);
  });
});

describe("disabled (no session secret)", () => {
  it("keeps the app open and renders forms, but rejects auth posts", async () => {
    const { app } = makeApp({});
    expect((await app.request("/")).status).toBe(200);

    const login = await app.request("/login");
    expect(login.status).toBe(200);
    await expect(login.text()).resolves.toContain('action="/auth/login"');

    const loginPost = await postForm(app, "/auth/login", {
      email: EMAIL,
      password: PASSWORD,
    });
    expect(loginPost.status).toBe(503);
    await expect(loginPost.text()).resolves.toContain(
      "로그인이 설정되지 않았습니다.",
    );

    const signupPost = await postForm(app, "/auth/signup", {
      email: EMAIL,
      password: PASSWORD,
    });
    expect(signupPost.status).toBe(503);

    expect((await app.request("/account")).status).toBe(503);
  });
});
