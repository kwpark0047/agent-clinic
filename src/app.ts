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
import { listPatients } from "./db.ts";
import { homePage } from "./views/home.ts";
import { notFoundPage } from "./views/not-found.ts";
import { serverErrorPage } from "./views/server-error.ts";

export function createApp(db: DatabaseSync, auth: AuthConfig = {}): Hono {
  const app = new Hono();
  const enabled = authEnabled(auth);

  const userEmailOf = (c: Context): string | undefined =>
    currentSessionUser(c.req.header("cookie"), auth)?.email;

  // 로그인이 활성화된 경우에만 전체 경로를 보호한다.
  // 로그인 관련 경로와 정적 CSS는 통과시킨다.
  app.use("*", async (c, next) => {
    if (!enabled) {
      return next();
    }
    const path = c.req.path;
    if (
      path === "/login" ||
      path.startsWith("/auth/") ||
      path === "/pico.min.css" ||
      path === "/style.css"
    ) {
      return next();
    }
    if (currentSessionUser(c.req.header("cookie"), auth) !== undefined) {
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

  app.get("/", (c) => c.html(homePage(listPatients(db), userEmailOf(c))));

  app.route("/", createPagesRoute(db, auth));
  app.route("/api/patients", createPatientsRoute(db));

  app.notFound((c) => c.html(notFoundPage(userEmailOf(c)), 404));

  app.onError((err, c) => {
    console.error(err);
    return c.html(serverErrorPage(userEmailOf(c)), 500);
  });

  return app;
}
