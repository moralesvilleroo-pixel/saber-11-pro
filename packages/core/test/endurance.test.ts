import { describe, expect, it } from "vitest";
import {
  consistencyStreak,
  consistentDays,
  dayKey,
  MIN_DAILY_ANSWERS,
  mockLevelForScale,
  nextMockLevel,
  splitMockExam,
} from "../src/session/endurance.js";

describe("niveles de resistencia", () => {
  it("sube de nivel y no pasa del 3", () => {
    expect(nextMockLevel([])).toBe(1);
    expect(nextMockLevel([1])).toBe(2);
    expect(nextMockLevel([2, 1])).toBe(3);
    expect(nextMockLevel([3])).toBe(3);
  });

  it("asocia la escala con su nivel; una escala desconocida es el examen completo", () => {
    expect(mockLevelForScale(0.25)).toMatchObject({ level: 1, parts: 1 });
    expect(mockLevelForScale(0.5)).toMatchObject({ level: 2, parts: 2, breakSeconds: 300 });
    expect(mockLevelForScale(0.7).level).toBe(3);
  });
});

describe("splitMockExam", () => {
  it("parte en dos con tiempo proporcional que suma el total", () => {
    const p = splitMockExam(151, 16_200, 2);
    expect(p).toHaveLength(2);
    expect(p[0]).toMatchObject({ start: 0, end: 76 });
    expect(p[1]).toMatchObject({ start: 76, end: 151 });
    expect(p[0]!.timeLimitSeconds + p[1]!.timeLimitSeconds).toBe(16_200);
  });

  it("no parte un simulacro de una sola sesion ni uno diminuto", () => {
    expect(splitMockExam(40, 4000, 1)).toEqual([{ start: 0, end: 40, timeLimitSeconds: 4000 }]);
    expect(splitMockExam(3, 300, 2)).toHaveLength(1);
  });
});

describe("rachas por constancia", () => {
  const at = (iso: string) => Date.parse(iso);

  it("usa la fecha de Colombia: las 11 p. m. del 28 siguen siendo el 28", () => {
    expect(dayKey(at("2026-11-29T04:00:00Z"))).toBe("2026-11-28");
    expect(dayKey(at("2026-11-29T05:00:00Z"))).toBe("2026-11-29");
  });

  it("solo cuenta los dias con la sesion diaria cumplida", () => {
    const daily = (iso: string, n: number) => Array.from({ length: n }, () => ({ mode: "fsrs_daily", answeredAt: at(iso) }));
    const days = consistentDays([
      ...daily("2026-11-27T15:00:00Z", MIN_DAILY_ANSWERS),
      ...daily("2026-11-28T15:00:00Z", MIN_DAILY_ANSWERS - 1),
      ...Array.from({ length: 20 }, () => ({ mode: "mock_exam", answeredAt: at("2026-11-28T15:00:00Z") })),
    ]);
    expect(days).toEqual(["2026-11-27"]);
  });

  it("la racha sigue viva si hoy aun no se cumple, y se corta con un dia sin cumplir", () => {
    const days = ["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-26", "2026-11-27", "2026-11-28"];
    expect(consistencyStreak(days, "2026-11-29")).toEqual({ current: 3, best: 3, doneToday: false });
    expect(consistencyStreak([...days, "2026-11-29"], "2026-11-29")).toEqual({ current: 4, best: 4, doneToday: true });
    expect(consistencyStreak(days, "2026-11-30").current).toBe(0);
    expect(consistencyStreak([], "2026-11-30")).toEqual({ current: 0, best: 0, doneToday: false });
  });
});
