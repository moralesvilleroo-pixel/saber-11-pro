import type { MockLevel } from "@icfes/core";
import { readJson, removeKey, writeJson } from "./localStore";

/**
 * Niveles de simulacro completados y dias en que se cerro el ciclo de repasos. Viven en este dispositivo,
 * separados por cuenta como las marcadas. La racha principal se calcula con los intentos, que sí se sincronizan.
 */
const levelsKey = (scope: string) => `s11-simulacros-${scope}`;
const cyclesKey = (scope: string) => `s11-ciclos-${scope}`;

export function loadMockLevels(scope: string): MockLevel[] {
  const v = readJson<unknown>(levelsKey(scope), []);
  return Array.isArray(v) ? v.filter((x): x is MockLevel => x === 1 || x === 2 || x === 3) : [];
}

export function saveMockLevel(scope: string, level: MockLevel): void {
  const levels = loadMockLevels(scope);
  if (!levels.includes(level)) writeJson(levelsKey(scope), [...levels, level].sort());
}

export function loadCycleDays(scope: string): string[] {
  const v = readJson<unknown>(cyclesKey(scope), []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Guarda el dia en que el estudiante dejo en cero sus repasos vencidos (ultimos 400 dias). */
export function saveCycleDay(scope: string, day: string): void {
  const days = loadCycleDays(scope);
  if (!days.includes(day)) writeJson(cyclesKey(scope), [...days, day].sort().slice(-400));
}

export function clearHabits(scope: string): void {
  removeKey(levelsKey(scope));
  removeKey(cyclesKey(scope));
}
