import type { DatabaseSync } from "node:sqlite";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { createPatientsRoute } from "./routes/patients.ts";
import { createPagesRoute } from "./routes/pages.ts";
import { listPatients } from "./db.ts";
import { homePage } from "./views/home.ts";
import { notFoundPage } from "./views/not-found.ts";
import { serverErrorPage } from "./views/server-error.ts";

export function createApp(db: DatabaseSync): Hono {
  const app = new Hono();

  app.use("/*", serveStatic({ root: "./public" }));

  app.get("/", (c) => c.html(homePage(listPatients(db))));

  app.route("/", createPagesRoute(db));
  app.route("/api/patients", createPatientsRoute(db));

  app.notFound((c) => c.html(notFoundPage(), 404));

  app.onError((err, c) => {
    console.error(err);
    return c.html(serverErrorPage(), 500);
  });

  return app;
}
