import { Hono } from "hono";

export type Patient = {
  id: number;
  name: string;
  model: string;
  symptom: string;
  createdAt: string;
};

// Phase 1에는 DB가 없으므로 빈 목록을 반환한다.
// Phase 3에서 이 배열을 node:sqlite 조회 결과로 교체한다.
const patients: Patient[] = [];

export const patientsRoute = new Hono();

patientsRoute.get("/", (c) => {
  return c.json({ success: true, data: { patients } });
});
