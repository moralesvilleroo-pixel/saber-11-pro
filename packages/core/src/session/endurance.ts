// Simulacro por niveles de resistencia y rachas por constancia (grupo 5 de las mejoras de estudio).

const DAY_MS = 86_400_000;

export type MockLevel = 1 | 2 | 3;

export interface MockLevelInfo {
  level: MockLevel;
  /** Fraccion del examen real. */
  scale: number;
  /** Partes (sesiones) en que se divide. */
  parts: 1 | 2;
  /** Pausa controlada entre partes, en segundos. */
  breakSeconds: number;
}

/**
 * Resistencia progresiva: un cuarto del examen en una sola sesion, luego la mitad en dos sesiones con pausa
 * corta, y al final el examen completo en dos sesiones con la pausa del dia del examen.
 */
export const MOCK_LEVELS: readonly MockLevelInfo[] = [
  { level: 1, scale: 0.25, parts: 1, breakSeconds: 0 },
  { level: 2, scale: 0.5, parts: 2, breakSeconds: 5 * 60 },
  { level: 3, scale: 1, parts: 2, breakSeconds: 15 * 60 },
];

export function mockLevelForScale(scale: number): MockLevelInfo {
  return MOCK_LEVELS.find((l) => l.scale === scale) ?? (MOCK_LEVELS[2] as MockLevelInfo);
}

/** Nivel sugerido: el siguiente al mas alto completado (o el 1 si no hay ninguno). */
export function nextMockLevel(completed: readonly MockLevel[]): MockLevel {
  const best = completed.reduce<number>((m, l) => Math.max(m, l), 0);
  return Math.min(3, best + 1) as MockLevel;
}

export interface MockPart {
  /** Indice de la primera pregunta (incluida). */
  start: number;
  /** Indice final (excluido). */
  end: number;
  timeLimitSeconds: number;
}

/**
 * Divide el simulacro en partes del mismo tamano (la primera se lleva la sobrante). El tiempo de cada parte es
 * proporcional a sus preguntas. Con menos de 2 preguntas por parte no se divide.
 */
export function splitMockExam(itemCount: number, totalSeconds: number, parts: 1 | 2): MockPart[] {
  const n = Math.max(0, Math.floor(itemCount));
  if (parts === 1 || n < 4) return [{ start: 0, end: n, timeLimitSeconds: totalSeconds }];
  const cut = Math.ceil(n / 2);
  const t1 = Math.round((totalSeconds * cut) / n);
  return [
    { start: 0, end: cut, timeLimitSeconds: t1 },
    { start: cut, end: n, timeLimitSeconds: totalSeconds - t1 },
  ];
}

/** Fecha local "AAAA-MM-DD" con un desfase fijo en minutos (Colombia: -300, sin horario de verano). */
export function dayKey(ms: number, offsetMinutes = -300): string {
  return new Date(ms + offsetMinutes * 60_000).toISOString().slice(0, 10);
}

/** Minimo de respuestas de la sesion diaria en un dia para que cuente como dia constante. */
export const MIN_DAILY_ANSWERS = 10;

/**
 * Dias en que se completo el habito: al menos MIN_DAILY_ANSWERS respuestas de la sesion diaria (repasos FSRS,
 * practica intercalada o bandeja de repaso). Las de diagnostico o simulacro no cuentan.
 */
export function consistentDays(
  attempts: readonly { mode: string; answeredAt: number }[],
  offsetMinutes = -300,
  minAnswers = MIN_DAILY_ANSWERS,
): string[] {
  const perDay = new Map<string, number>();
  for (const a of attempts) {
    if (a.mode !== "fsrs_daily") continue;
    const k = dayKey(a.answeredAt, offsetMinutes);
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }
  return [...perDay].filter(([, n]) => n >= minAnswers).map(([k]) => k).sort();
}

export interface ConsistencyStreak {
  /** Dias seguidos hasta hoy (o hasta ayer si hoy aun no se cumple). */
  current: number;
  best: number;
  doneToday: boolean;
}

function prevKey(key: string): string {
  return new Date(Date.parse(`${key}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);
}

/**
 * Racha por constancia, no por abrir la app: cuenta dias en que se cumplio la sesion diaria o se cerro el ciclo
 * de repasos. Si hoy aun no se cumple, la racha sigue viva con lo de ayer.
 */
export function consistencyStreak(days: Iterable<string>, todayKey: string): ConsistencyStreak {
  const set = new Set([...days].filter((d) => d <= todayKey));
  const doneToday = set.has(todayKey);
  let current = 0;
  for (let k = doneToday ? todayKey : prevKey(todayKey); set.has(k); k = prevKey(k)) current++;
  let best = 0;
  for (const d of set) {
    if (set.has(prevKey(d))) continue;
    let len = 0;
    for (let k = d; set.has(k); k = new Date(Date.parse(`${k}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10)) len++;
    best = Math.max(best, len);
  }
  return { current, best, doneToday };
}
