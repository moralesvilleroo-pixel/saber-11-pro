import { describe, expect, it } from "vitest";
import {
  buildRescueSession,
  evidenceProgress,
  MASTERY_TARGET,
  type RescueQuestion,
} from "../src/session/evidenceProgress.js";

const NOW = Date.UTC(2026, 10, 29, 12);
const DAY = 86_400_000;

describe("evidenceProgress", () => {
  it("ordena por ganancia: una evidencia debil de Matematicas vale mas que una igual de Ingles", () => {
    const attempts = [
      { evidenceId: "MA.E1", subject: "MA" as const, correct: false, answeredAt: NOW },
      { evidenceId: "IN.E1", subject: "IN" as const, correct: false, answeredAt: NOW },
      { evidenceId: "LC.E1", subject: "LC" as const, correct: true, answeredAt: NOW },
      { evidenceId: "LC.E1", subject: "LC" as const, correct: true, answeredAt: NOW },
      { evidenceId: "LC.E1", subject: "LC" as const, correct: true, answeredAt: NOW },
      { evidenceId: "LC.E1", subject: "LC" as const, correct: true, answeredAt: NOW },
    ];
    const p = evidenceProgress(attempts, { MA: 10, IN: 10, LC: 10 }, NOW);
    expect(p.map((e) => e.evidenceId)).toEqual(["MA.E1", "IN.E1", "LC.E1"]);
    const ma = p[0]!;
    expect(ma.mastery).toBeCloseTo(0.25);
    // (0.85 - 0.25) * 100 / 10 = 6 puntos en MA; 6 * 3 * 5 / 13
    expect(ma.potentialGain).toBeCloseTo(((MASTERY_TARGET - 0.25) * 10 * 3 * 5) / 13);
    expect(p[1]!.potentialGain).toBeCloseTo(ma.potentialGain / 3);
    expect(p[2]!.potentialGain).toBe(0);
    expect(ma.trend).toBeNull();
  });

  it("mide la evolucion frente a hace una semana", () => {
    const p = evidenceProgress(
      [
        { evidenceId: "SC.E1", subject: "SC", correct: false, answeredAt: NOW - 10 * DAY },
        { evidenceId: "SC.E1", subject: "SC", correct: true, answeredAt: NOW - DAY },
        { evidenceId: "SC.E1", subject: "SC", correct: true, answeredAt: NOW },
      ],
      { SC: 5 },
      NOW,
    );
    expect(p[0]?.attempts).toBe(3);
    expect(p[0]?.correct).toBe(2);
    expect(p[0]?.trend).toBeGreaterThan(0.2);
  });

  it("ignora intentos con fecha futura", () => {
    expect(evidenceProgress([{ evidenceId: "E", subject: "MA", correct: true, answeredAt: NOW + DAY }], {}, NOW)).toEqual([]);
  });
});

describe("buildRescueSession", () => {
  const unseen: RescueQuestion[] = [
    { questionId: "ma-1", subject: "MA", evidenceId: "MA.E1" },
    { questionId: "ma-2", subject: "MA", evidenceId: "MA.E1" },
    { questionId: "lc-1", subject: "LC", evidenceId: "LC.E1" },
    { questionId: "cn-1", subject: "CN", evidenceId: "CN.E1" },
  ];
  const cards = [
    { questionId: "c-a", subject: "SC" as const, retrievability: 0.4 },
    { questionId: "c-b", subject: "LC" as const, retrievability: 0.7 },
    { questionId: "c-c", subject: "MA" as const, retrievability: 0.2 },
    { questionId: "c-ok", subject: "MA" as const, retrievability: 0.97 },
  ];

  it("toma las tarjetas en riesgo y completa con las evidencias debiles, alternando evidencias", () => {
    const ids = buildRescueSession({ cards, weakEvidences: ["MA.E1", "LC.E1"], unseen, size: 6 });
    expect(ids).toHaveLength(6);
    expect(ids).not.toContain("c-ok");
    expect(ids).not.toContain("cn-1");
    expect(new Set(ids)).toEqual(new Set(["c-c", "c-a", "c-b", "ma-1", "lc-1", "ma-2"]));
  });

  it("prioriza la menor recuperabilidad cuando el cupo no alcanza", () => {
    const ids = buildRescueSession({ cards, weakEvidences: [], unseen: [], size: 2 });
    expect(new Set(ids)).toEqual(new Set(["c-c", "c-a"]));
  });

  it("sin tarjetas en riesgo usa solo las evidencias debiles", () => {
    const ids = buildRescueSession({ cards: [], weakEvidences: ["MA.E1", "CN.E1"], unseen, size: 3 });
    expect(new Set(ids)).toEqual(new Set(["ma-1", "cn-1", "ma-2"]));
    expect(ids[0]).not.toBe(undefined);
  });

  it("evita dos seguidas de la misma prueba cuando puede", () => {
    const ids = buildRescueSession({ cards, weakEvidences: ["MA.E1", "LC.E1"], unseen, size: 6 });
    const subj = (id: string) => [...cards, ...unseen].find((x) => x.questionId === id)?.subject;
    for (let i = 1; i < ids.length; i++) expect(subj(ids[i]!)).not.toBe(subj(ids[i - 1]!));
  });
});
