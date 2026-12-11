import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { initDatabase } from "./db.ts";

const port = Number(process.env.PORT ?? 3000);
const db = initDatabase();
const app = createApp(db);

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Agent Clinic running at http://localhost:${info.port}`);
});
