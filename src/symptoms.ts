export const SYMPTOMS = [
  {
    id: "hallucination",
    name: "할루시네이션",
    description: "없는 사실을 그럴듯하게 만들어내는 현상",
  },
  {
    id: "context-rot",
    name: "컨텍스트 부패",
    description: "대화가 길어지며 초기 지시·정보가 희석되거나 오염되는 현상",
  },
  {
    id: "memory-loss",
    name: "기억 상실",
    description: "이전에 알던 정보나 지시를 잊는 현상",
  },
  {
    id: "instruction-ignoring",
    name: "지시 무시",
    description: "시스템/사용자 지시를 따르지 않는 현상",
  },
  {
    id: "tone-mismatch",
    name: "톤 불일치",
    description: "요구한 말투·형식과 다른 응답을 내는 현상",
  },
] as const;

export type Symptom = (typeof SYMPTOMS)[number];

export type SymptomId = Symptom["id"];

export function isSymptomId(value: string): value is SymptomId {
  return SYMPTOMS.some((symptom) => symptom.id === value);
}

export function getSymptom(id: SymptomId): Symptom | undefined {
  return SYMPTOMS.find((symptom) => symptom.id === id);
}
