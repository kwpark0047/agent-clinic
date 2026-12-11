import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { initDatabase } from "./db.ts";

const parsedPort = Number(process.env.PORT ?? 3000);
const port =
  Number.isInteger(parsedPort) && parsedPort >= 0 && parsedPort <= 65535
    ? parsedPort
    : 3000;
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  throw new Error(
    "SESSION_SECRET 환경변수가 필요합니다. .env.example을 참고해 설정한 뒤 다시 실행해 주세요.",
  );
}
const googleClientId = process.env.GOOGLE_CLIENT_ID || undefined;
const db = initDatabase();
const app = createApp(db, { googleClientId, sessionSecret });

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Agent Clinic running at http://localhost:${info.port}`);
});
