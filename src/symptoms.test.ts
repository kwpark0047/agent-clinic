import { describe, expect, it } from "vitest";
import {
  SYMPTOMS,
  getSymptom,
  isSymptomId,
  type SymptomId,
} from "./symptoms.ts";

describe("SYMPTOMS", () => {
  it("defines exactly the five symptoms", () => {
    expect(SYMPTOMS.map((symptom) => symptom.id)).toEqual([
      "hallucination",
      "context-rot",
      "memory-loss",
      "instruction-ignoring",
      "tone-mismatch",
    ]);
  });

  it("has unique ids and non-empty names and descriptions", () => {
    const ids = SYMPTOMS.map((symptom) => symptom.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const symptom of SYMPTOMS) {
      expect(symptom.name.length).toBeGreaterThan(0);
      expect(symptom.description.length).toBeGreaterThan(0);
    }
  });
});

describe("isSymptomId", () => {
  it("accepts defined ids", () => {
    const values: string[] = [
      "hallucination",
      "context-rot",
      "memory-loss",
      "instruction-ignoring",
      "tone-mismatch",
    ];

    for (const value of values) {
      expect(isSymptomId(value)).toBe(true);
    }
  });

  it("rejects unknown values", () => {
    expect(isSymptomId("unknown")).toBe(false);
    expect(isSymptomId("")).toBe(false);
    expect(isSymptomId("Hallucination")).toBe(false);
  });
});

describe("getSymptom", () => {
  it("returns the symptom with its display name", () => {
    const symptom = getSymptom("hallucination");

    expect(symptom?.name).toBe("할루시네이션");
    expect(symptom?.description).toContain("없는 사실");
  });

  it("narrows with isSymptomId before lookup", () => {
    const raw: string = "context-rot";

    if (isSymptomId(raw)) {
      const id: SymptomId = raw;
      expect(getSymptom(id)?.name).toBe("컨텍스트 부패");
    } else {
      throw new Error("expected a defined symptom id");
    }
  });
});
