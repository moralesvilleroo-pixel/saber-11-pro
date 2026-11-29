import { SUBJECT_WEIGHTS, type SubjectCode } from "../schemas.js";
import { evidenceMasteryFromAttempts } from "./sessionBuilder.js";

const DAY_MS = 86_400_000;
/** Dominio que se considera "dominada" para calcular cuanto falta. */
export const MASTERY_TARGET = 0.85;
/** Ventana para medir la evolucion reciente. */
export const TREND_WINDOW_DAYS = 7;

export interface EvidenceAttempt {
  evidenceId: string;
  subject: SubjectCode;
  correct: boolean;
  answeredAt: number;
}

export interface EvidenceProgress {
  evidenceId: string;
  subject: SubjectCode;
  attempts: number;
  correct: number;
  /** Dominio estimado hoy (0-1), con suavizado y decaimiento por antiguedad. */
  mastery: number;
  /** Cambio de dominio frente a hace TREND_WINDOW_DAYS dias; null si no habia intentos antes. */
  trend: number | null;
  /** Puntos de Puntaje Global (0-500) que aportaria llevar esta evidencia a MASTERY_TARGET. */
  potentialGain: number;
}

/**
 * Evolucion por evidencia y ganancia estimada. La ganancia supone que cada evidencia pesa lo mismo dentro de
 * su prueba: subir el dominio de m a MASTERY_TARGET mueve la prueba (target - m) * 100 / evidencias, y eso se
 * lleva al Puntaje Global con los pesos oficiales (3 o 1 sobre 13, por 5).
 */
export function evidenceProgress(
  attempts: readonly EvidenceAttempt[],
  evidencesPerSubject: Partial<Record<SubjectCode, number>>,
  now: number,
): EvidenceProgress[] {
  const groups = new Map<string, EvidenceAttempt[]>();
  for (const a of attempts) {
    if (a.answeredAt > now) continue;
    const list = groups.get(a.evidenceId) ?? [];
    list.push(a);
    groups.set(a.evidenceId, list);
  }
  const pastCut = now - TREND_WINDOW_DAYS * DAY_MS;
  const out: EvidenceProgress[] = [];
  for (const [evidenceId, list] of groups) {
    const subject = list[0]?.subject;
    if (!subject) continue;
    const mastery = evidenceMasteryFromAttempts(list, now)[0]?.mastery ?? 0.5;
    const before = list.filter((a) => a.answeredAt <= pastCut);
    const past = before.length > 0 ? (evidenceMasteryFromAttempts(before, pastCut)[0]?.mastery ?? null) : null;
    const n = Math.max(1, evidencesPerSubject[subject] ?? 1);
    const subjectDelta = (Math.max(0, MASTERY_TARGET - mastery) * 100) / n;
    out.push({
      evidenceId,
      subject,
      attempts: list.length,
      correct: list.filter((a) => a.correct).length,
      mastery,
      trend: past === null ? null : mastery - past,
      potentialGain: (subjectDelta * SUBJECT_WEIGHTS[subject] * 5) / 13,
    });
  }
  return out.sort((x, y) => y.potentialGain - x.potentialGain || (x.evidenceId < y.evidenceId ? -1 : 1));
}

export interface RescueCard {
  questionId: string;
  subject: SubjectCode;
  retrievability: number;
}

export interface RescueQuestion {
  questionId: string;
  subject: SubjectCode;
  evidenceId: string;
}

export interface RescueInput {
  /** Tarjetas FSRS ya estudiadas, vencidas o no, con su recuperabilidad actual. */
  cards: readonly RescueCard[];
  /** Evidencias de la mas debil a la menos debil. */
  weakEvidences: readonly string[];
  /** Preguntas que el estudiante aun no ha visto. */
  unseen: readonly RescueQuestion[];
  size?: number;
}

export const RESCUE_SIZE = 15;
/** Solo se rescatan tarjetas por debajo de esta recuperabilidad. */
export const RESCUE_MAX_RETRIEVABILITY = 0.9;

/**
 * Sesion de rescate antes de un simulacro: ~60 % tarjetas FSRS en riesgo (menor recuperabilidad primero) y el
 * resto preguntas nuevas de las evidencias mas debiles, una por evidencia en cada vuelta. Si una parte no
 * alcanza, la otra completa. Devuelve los ids intercalando pruebas cuando se puede.
 */
export function buildRescueSession(input: RescueInput): string[] {
  const size = Math.max(0, input.size ?? RESCUE_SIZE);
  const risky = input.cards
    .filter((c) => c.retrievability < RESCUE_MAX_RETRIEVABILITY)
    .sort((a, b) => a.retrievability - b.retrievability || (a.questionId < b.questionId ? -1 : 1));

  const byEvidence = new Map<string, RescueQuestion[]>();
  for (const q of [...input.unseen].sort((a, b) => (a.questionId < b.questionId ? -1 : 1))) {
    const list = byEvidence.get(q.evidenceId) ?? [];
    list.push(q);
    byEvidence.set(q.evidenceId, list);
  }
  const weak: RescueQuestion[] = [];
  const queues = input.weakEvidences.map((e) => [...(byEvidence.get(e) ?? [])]);
  while (queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.shift();
      if (next) weak.push(next);
    }
  }

  const fsrsQuota = Math.min(risky.length, Math.max(size - weak.length, Math.ceil(size * 0.6)));
  const picked: { questionId: string; subject: SubjectCode }[] = risky.slice(0, fsrsQuota);
  for (const q of weak) {
    if (picked.length >= size) break;
    if (!picked.some((p) => p.questionId === q.questionId)) picked.push(q);
  }
  return interleave(picked.slice(0, size)).map((p) => p.questionId);
}

function interleave<T extends { subject: SubjectCode }>(items: T[]): T[] {
  const rest = [...items];
  const out: T[] = [];
  while (rest.length > 0) {
    const last = out[out.length - 1]?.subject;
    const i = rest.findIndex((x) => x.subject !== last);
    out.push(...rest.splice(i === -1 ? 0 : i, 1));
  }
  return out;
}
