import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { patientsRoute } from "./routes/patients.ts";
import { homePage } from "./views/home.ts";

const app = new Hono();

app.use("/*", serveStatic({ root: "./public" }));

app.get("/", (c) => c.html(homePage()));

app.route("/api/patients", patientsRoute);

const port = Number(process.env.PORT ?? 3000);

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Agent Clinic running at http://localhost:${info.port}`);
});
