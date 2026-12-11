import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { patientsRoute } from "./routes/patients.ts";
import { homePage } from "./views/home.ts";
import { notFoundPage } from "./views/not-found.ts";

export const app = new Hono();

app.use("/*", serveStatic({ root: "./public" }));

app.get("/", (c) => c.html(homePage()));

app.route("/api/patients", patientsRoute);

app.notFound((c) => c.html(notFoundPage(), 404));
