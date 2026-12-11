import type { DatabaseSync } from "node:sqlite";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono, type Context } from "hono";
import {
  authEnabled,
  currentSessionUser,
  type AuthConfig,
} from "./auth.ts";
import { createPatientsRoute } from "./routes/patients.ts";
import { createPagesRoute } from "./routes/pages.ts";
import { getUserById, listPatients } from "./db.ts";
import { homePage } from "./views/home.ts";
import type { LayoutUser } from "./views/layout.ts";
import { notFoundPage } from "./views/not-found.ts";
import { serverErrorPage } from "./views/server-error.ts";

/** 세션 쿠키의 userId로 DB 사용자를 찾아 헤더 표시 정보를 만든다. 없으면 undefined다. */
export function layoutUserOf(
  db: DatabaseSync,
  cookieHeader: string | undefined,
  auth: AuthConfig,
): LayoutUser | undefined {
  if (!authEnabled(auth)) {
    return undefined;
  }
  const session = currentSessionUser(cookieHeader, auth);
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
    ...(account.picture !== null ? { picture: account.picture } : {}),
  };
}

export function createApp(db: DatabaseSync, auth: AuthConfig = {}): Hono {
  const app = new Hono();
  const enabled = authEnabled(auth);

  const userOf = (c: Context): LayoutUser | undefined =>
    layoutUserOf(db, c.req.header("cookie"), auth);

  // 로그인이 활성화된 경우에만 전체 경로를 보호한다.
  // 로그인 관련 경로와 정적 CSS는 통과시킨다.
  // 세션만으로는 부족하고 DB에 실제로 존재하는 사용자여야 통과한다 (탈퇴 즉시 무효).
  app.use("*", async (c, next) => {
    if (!enabled) {
      return next();
    }
    const path = c.req.path;
    if (
      path === "/login" ||
      path === "/signup" ||
      path.startsWith("/auth/") ||
      path === "/pico.min.css" ||
      path === "/style.css"
    ) {
      return next();
    }
    const session = currentSessionUser(c.req.header("cookie"), auth);
    if (
      session?.userId !== undefined &&
      getUserById(db, session.userId) !== undefined
    ) {
      return next();
    }
    if (path.startsWith("/api/")) {
      return c.json(
        {
          success: false,
          error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." },
        },
        401,
      );
    }
    return c.redirect("/login", 302);
  });

  app.use("/*", serveStatic({ root: "./public" }));

  app.get("/", (c) => c.html(homePage(listPatients(db), userOf(c))));

  app.route("/", createPagesRoute(db, auth));
  app.route("/api/patients", createPatientsRoute(db));

  app.notFound((c) => c.html(notFoundPage(userOf(c)), 404));

  app.onError((err, c) => {
    console.error(err);
    return c.html(serverErrorPage(userOf(c)), 500);
  });

  return app;
}
