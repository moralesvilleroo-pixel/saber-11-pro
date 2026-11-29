import { describe, expect, it } from "vitest";
import {
  classifyPace,
  speedAccuracyProfile,
  trailingErrorStreak,
  type TimedResponse,
} from "../src/session/pacing.js";

const r = (correct: boolean, seconds: number): TimedResponse => ({
  correct,
  responseTimeMs: seconds * 1000,
  expectedTimeMs: 100_000,
});

describe("classifyPace", () => {
  it("usa 0.5x y 1.5x del tiempo esperado", () => {
    expect(classifyPace(40_000, 100_000)).toBe("fast");
    expect(classifyPace(100_000, 100_000)).toBe("normal");
    expect(classifyPace(160_000, 100_000)).toBe("slow");
    expect(classifyPace(10_000, 0)).toBe("normal");
  });
});

describe("speedAccuracyProfile", () => {
  it("no da perfil con menos de 5 respuestas", () => {
    expect(speedAccuracyProfile([r(false, 10), r(false, 10)]).profile).toBeNull();
  });

  it("detecta al precipitado: errores rápidos", () => {
    const res = speedAccuracyProfile([r(false, 10), r(false, 20), r(false, 30), r(true, 100), r(true, 90)]);
    expect(res.profile).toBe("precipitado");
    expect(res.counts.fast.wrong).toBe(3);
  });

  it("detecta al lento: acierta pero se pasa del tiempo", () => {
    const res = speedAccuracyProfile([r(true, 200), r(true, 180), r(true, 170), r(false, 100), r(true, 100)]);
    expect(res.profile).toBe("lento");
  });

  it("equilibrado cuando no hay patrón", () => {
    expect(speedAccuracyProfile([r(true, 100), r(false, 90), r(true, 110), r(true, 80), r(false, 120)]).profile).toBe(
      "equilibrado",
    );
  });
});

describe("trailingErrorStreak", () => {
  it("cuenta los fallos seguidos del final", () => {
    expect(trailingErrorStreak([true, false, false, false])).toBe(3);
    expect(trailingErrorStreak([false, true])).toBe(0);
    expect(trailingErrorStreak([])).toBe(0);
  });
});
