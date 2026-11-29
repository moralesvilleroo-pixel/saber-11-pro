import type { StudyMode } from "./types";

export const MODE_SLUGS: Record<string, StudyMode> = {
  relampago: "diagnostic",
  diagnostico: "diagnostic",
  diaria: "fsrs_daily",
  simulacro: "mock_exam",
  marcadas: "fsrs_daily",
  errores: "fsrs_daily",
  rescate: "fsrs_daily",
};

/**
 * Bandeja de repaso: preguntas marcadas, errores recientes o rescate antes del simulacro
 * (se repasan como sesión diaria, con FSRS-6).
 */
export type ReviewSet = "marked" | "errors" | "rescue";

export function reviewSetFromSlug(slug: string | string[] | undefined): ReviewSet | null {
  const s = Array.isArray(slug) ? slug[0] : slug;
  return s === "marcadas" ? "marked" : s === "errores" ? "errors" : s === "rescate" ? "rescue" : null;
}

export function modeFromSlug(slug: string | string[] | undefined): StudyMode | null {
  const s = Array.isArray(slug) ? slug[0] : slug;
  return (s && MODE_SLUGS[s]) || null;
}

/** "relampago" = diagnóstico de 5 preguntas, una por prueba (se guarda como diagnóstico). */
export function isQuickSlug(slug: string | string[] | undefined): boolean {
  return (Array.isArray(slug) ? slug[0] : slug) === "relampago";
}

/** Resistencia progresiva (PRD 3.5): "cuarto" = nivel 1, "media" = nivel 2, "completo" o nada = nivel 3. */
export function mockScaleFromParam(v: string | string[] | undefined): number | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "media" ? 0.5 : s === "cuarto" ? 0.25 : s === "completo" ? 1 : undefined;
}
