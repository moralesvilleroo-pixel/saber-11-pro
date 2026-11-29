import { readJson, writeJson } from "./localStore";

/**
 * Preguntas marcadas para revisar. Viven en este dispositivo (localStorage), separadas por cuenta,
 * para no mezclar las de dos estudiantes que comparten equipo. No se sincronizan con Supabase.
 */
function key(scope: string): string {
  return `s11-marcadas-${scope}`;
}

export function loadMarks(scope: string): string[] {
  const v = readJson<unknown>(key(scope), []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Marca o desmarca; devuelve si quedó marcada. Las más recientes van primero. */
export function toggleMark(scope: string, questionId: string): boolean {
  const marks = loadMarks(scope);
  const marked = !marks.includes(questionId);
  writeJson(key(scope), marked ? [questionId, ...marks] : marks.filter((id) => id !== questionId));
  return marked;
}
