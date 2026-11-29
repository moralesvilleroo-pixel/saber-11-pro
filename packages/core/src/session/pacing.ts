/**
 * Ritmo y relación precisión-velocidad (pedido de Osman, 2026-11-28). Mismos umbrales que
 * `suggestRating`: menos de 0.5x el tiempo esperado es rápido y más de 1.5x es lento.
 */
export type Pace = "fast" | "normal" | "slow";

export function classifyPace(responseTimeMs: number, expectedTimeMs: number): Pace {
  if (!(expectedTimeMs > 0) || !(responseTimeMs >= 0)) return "normal";
  const ratio = responseTimeMs / expectedTimeMs;
  return ratio < 0.5 ? "fast" : ratio > 1.5 ? "slow" : "normal";
}

export interface TimedResponse {
  correct: boolean;
  responseTimeMs: number;
  expectedTimeMs: number;
}

export type SpeedProfile = "precipitado" | "lento" | "equilibrado";

export interface SpeedAccuracy {
  counts: Record<Pace, { correct: number; wrong: number }>;
  /** null cuando hay menos de `MIN_RESPONSES_FOR_PROFILE` respuestas. */
  profile: SpeedProfile | null;
}

export const MIN_RESPONSES_FOR_PROFILE = 5;

/**
 * Cruza tiempo y acierto para separar dos perfiles: "precipitado" (responde rápido y falla) y
 * "lento" (acierta pero gasta mucho más tiempo del que tendría en el examen).
 * Precipitado: al menos 3 errores rápidos y que sean el 40 % o más de los errores.
 * Lento: al menos 3 respuestas lentas y que sean el 30 % o más del total, con mayoría de aciertos entre ellas.
 * Si se cumplen ambos, gana el que tenga más respuestas.
 */
export function speedAccuracyProfile(responses: readonly TimedResponse[]): SpeedAccuracy {
  const counts: SpeedAccuracy["counts"] = {
    fast: { correct: 0, wrong: 0 },
    normal: { correct: 0, wrong: 0 },
    slow: { correct: 0, wrong: 0 },
  };
  for (const r of responses) counts[classifyPace(r.responseTimeMs, r.expectedTimeMs)][r.correct ? "correct" : "wrong"]++;
  if (responses.length < MIN_RESPONSES_FOR_PROFILE) return { counts, profile: null };

  const wrong = counts.fast.wrong + counts.normal.wrong + counts.slow.wrong;
  const slow = counts.slow.correct + counts.slow.wrong;
  const hasty = counts.fast.wrong >= 3 && counts.fast.wrong / Math.max(1, wrong) >= 0.4;
  const sluggish = slow >= 3 && slow / responses.length >= 0.3 && counts.slow.correct >= counts.slow.wrong;
  if (hasty && sluggish) return { counts, profile: counts.fast.wrong >= slow ? "precipitado" : "lento" };
  return { counts, profile: hasty ? "precipitado" : sluggish ? "lento" : "equilibrado" };
}

/** Fallos seguidos al final de la lista (la racha actual). */
export function trailingErrorStreak(corrects: readonly boolean[]): number {
  let n = 0;
  for (let i = corrects.length - 1; i >= 0 && corrects[i] === false; i--) n++;
  return n;
}
