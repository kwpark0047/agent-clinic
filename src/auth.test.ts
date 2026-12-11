import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import {
  authEnabled,
  createSessionToken,
  readSessionUser,
  verifyGoogleIdToken,
  type AuthConfig,
  type SessionUser,
} from "./auth.ts";
import { initDatabase } from "./db.ts";

const SECRET = "test-session-secret";
const CLIENT_ID = "test-client-id";
const USER: SessionUser = {
  sub: "1234567890",
  email: "user@example.com",
  name: "테스터",
};

function tokenInfoFetch(payload: unknown, ok = true): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(payload), {
      status: ok ? 200 : 400,
      headers: { "content-type": "application/json" },
    })) as unknown as typeof fetch;
}

function validTokenInfo(): Record<string, unknown> {
  return {
    iss: "https://accounts.google.com",
    aud: CLIENT_ID,
    exp: Math.floor(Date.now() / 1000) + 600,
    sub: USER.sub,
    email: USER.email,
    name: USER.name,
  };
}

describe("authEnabled", () => {
  it("requires both client id and session secret", () => {
    expect(authEnabled({})).toBe(false);
    expect(authEnabled({ googleClientId: CLIENT_ID })).toBe(false);
    expect(authEnabled({ sessionSecret: SECRET })).toBe(false);
    expect(
      authEnabled({ googleClientId: CLIENT_ID, sessionSecret: SECRET }),
    ).toBe(true);
  });
});

describe("session token", () => {
  it("round-trips a user through create and read", () => {
    const token = createSessionToken(USER, SECRET, 1_000);
    expect(readSessionUser(`session=${token}`, SECRET, 1_100)).toEqual(USER);
  });

  it("finds the session cookie among other cookies", () => {
    const token = createSessionToken(USER, SECRET, 1_000);
    expect(
      readSessionUser(`theme=dark; session=${token}; other=1`, SECRET, 1_100),
    ).toEqual(USER);
  });

  it("rejects a tampered signature", () => {
    const token = createSessionToken(USER, SECRET, 1_000);
    const tampered =
      token.slice(0, -1) + (token.endsWith("A") ? "B" : "A");
    expect(readSessionUser(`session=${tampered}`, SECRET, 1_100)).toBeUndefined();
  });

  it("rejects a token verified with the wrong secret", () => {
    const token = createSessionToken(USER, SECRET, 1_000);
    expect(
      readSessionUser(`session=${token}`, "other-secret", 1_100),
    ).toBeUndefined();
  });

  it("rejects an expired token", () => {
    const token = createSessionToken(USER, SECRET, 1_000);
    expect(
      readSessionUser(`session=${token}`, SECRET, 1_000 + 24 * 60 * 60 + 1),
    ).toBeUndefined();
  });

  it("rejects a missing or malformed cookie", () => {
    expect(readSessionUser(undefined, SECRET)).toBeUndefined();
    expect(readSessionUser("theme=dark", SECRET)).toBeUndefined();
    expect(readSessionUser("session=not-a-token", SECRET)).toBeUndefined();
  });
});

describe("verifyGoogleIdToken", () => {
  const auth = (overrides: Partial<AuthConfig> = {}): AuthConfig => ({
    googleClientId: CLIENT_ID,
    sessionSecret: SECRET,
    fetchFn: tokenInfoFetch(validTokenInfo()),
    ...overrides,
  });

  it("accepts a valid tokeninfo response", async () => {
    await expect(verifyGoogleIdToken("token", auth())).resolves.toEqual(USER);
  });

  it("accepts a tokeninfo response without a name", async () => {
    const { name: _name, ...withoutName } = validTokenInfo();
    const result = await verifyGoogleIdToken(
      "token",
      auth({ fetchFn: tokenInfoFetch(withoutName) }),
    );
    expect(result).toEqual({ ...USER, name: USER.email });
  });

  it.each([
    ["aud mismatch", { ...validTokenInfo(), aud: "another-client" }],
    [
      "expired token",
      {
        ...validTokenInfo(),
        exp: Math.floor(Date.now() / 1000) - 600,
      },
    ],
    ["wrong issuer", { ...validTokenInfo(), iss: "https://evil.example.com" }],
    ["missing email", { ...validTokenInfo(), email: "" }],
  ])("rejects %s", async (_label, payload) => {
    await expect(
      verifyGoogleIdToken("token", auth({ fetchFn: tokenInfoFetch(payload) })),
    ).resolves.toBeUndefined();
  });

  it("rejects a non-ok tokeninfo response", async () => {
    await expect(
      verifyGoogleIdToken(
        "token",
        auth({ fetchFn: tokenInfoFetch(validTokenInfo(), false) }),
      ),
    ).resolves.toBeUndefined();
  });

  it("rejects when no client id is configured", async () => {
    await expect(
      verifyGoogleIdToken("token", auth({ googleClientId: undefined })),
    ).resolves.toBeUndefined();
  });
});

function makeEnabledApp(fetchFn: typeof fetch) {
  return createApp(initDatabase(":memory:"), {
    googleClientId: CLIENT_ID,
    sessionSecret: SECRET,
    fetchFn,
  });
}

function postGoogle(app: ReturnType<typeof createApp>, body: string) {
  return app.request("/auth/google", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

describe("enabled login guard", () => {
  it("redirects unauthenticated page access to /login", async () => {
    const app = makeEnabledApp(tokenInfoFetch(validTokenInfo()));
    const res = await app.request("/");

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("/login");
  });

  it("returns 401 JSON for unauthenticated API access", async () => {
    const app = makeEnabledApp(tokenInfoFetch(validTokenInfo()));
    const res = await app.request("/api/patients");

    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({
      success: false,
      error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." },
    });
  });

  it("passes static CSS through the guard", async () => {
    const app = makeEnabledApp(tokenInfoFetch(validTokenInfo()));
    const res = await app.request("/style.css");

    expect(res.status).toBe(200);
  });

  it("renders the Google login page", async () => {
    const app = makeEnabledApp(tokenInfoFetch(validTokenInfo()));
    const res = await app.request("/login");

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("<title>로그인 | Agent Clinic</title>");
    expect(html).toContain("accounts.google.com/gsi/client");
    expect(html).toContain(CLIENT_ID);
  });
});

describe("enabled login flow", () => {
  it("issues a session cookie for a valid credential and admits the user", async () => {
    const app = makeEnabledApp(tokenInfoFetch(validTokenInfo()));

    const login = await postGoogle(app, JSON.stringify({ credential: "token" }));
    expect(login.status).toBe(200);
    await expect(login.json()).resolves.toEqual({
      success: true,
      data: { email: USER.email },
    });

    const setCookie = login.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("session=");
    expect(setCookie).toContain("HttpOnly");
    const cookiePair = setCookie.split(";")[0] ?? "";

    const home = await app.request("/", { headers: { cookie: cookiePair } });
    expect(home.status).toBe(200);
    await expect(home.text()).resolves.toContain(USER.email);
  });

  it("rejects an invalid credential with 401", async () => {
    const app = makeEnabledApp(
      tokenInfoFetch({ ...validTokenInfo(), aud: "another-client" }),
    );

    const res = await postGoogle(app, JSON.stringify({ credential: "token" }));

    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({
      success: false,
      error: {
        code: "INVALID_GOOGLE_TOKEN",
        message: "구글 토큰 검증에 실패했습니다.",
      },
    });
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("rejects a malformed JSON body with 400", async () => {
    const app = makeEnabledApp(tokenInfoFetch(validTokenInfo()));

    const res = await postGoogle(app, "not json");

    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("INVALID_REQUEST");
  });

  it("clears the session cookie on logout", async () => {
    const app = makeEnabledApp(tokenInfoFetch(validTokenInfo()));
    const token = createSessionToken(USER, SECRET);

    const res = await app.request("/auth/logout", {
      method: "POST",
      headers: { cookie: `session=${token}` },
    });

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("/login");
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

describe("disabled login (local mode)", () => {
  function makeDisabledApp() {
    return createApp(initDatabase(":memory:"), { sessionSecret: SECRET });
  }

  it("keeps the app open when no client id is configured", async () => {
    const app = makeDisabledApp();
    const res = await app.request("/");

    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<a href="/login">로그인</a>');
  });

  it("shows a 503 guidance page on /login", async () => {
    const app = makeDisabledApp();
    const res = await app.request("/login");

    expect(res.status).toBe(503);
    await expect(res.text()).resolves.toContain("GOOGLE_CLIENT_ID");
  });

  it("rejects google login posts with 503", async () => {
    const app = makeDisabledApp();

    const res = await postGoogle(app, JSON.stringify({ credential: "token" }));

    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("LOGIN_NOT_CONFIGURED");
  });

  it("also disables login when nothing is configured", async () => {
    const app = createApp(initDatabase(":memory:"));
    const res = await app.request("/login");

    expect(res.status).toBe(503);
  });
});
