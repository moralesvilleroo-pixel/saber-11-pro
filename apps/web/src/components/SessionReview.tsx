"use client";
import { classifyPace, speedAccuracyProfile, type Confidence, type SubjectCode } from "@icfes/core";
import { useState } from "react";
import type { OptionLabel, StudyQuestion } from "@/lib/study/types";
import { QuestionCard, SUBJECT_NAMES } from "./QuestionCard";

export interface SessionAnswer {
  question: StudyQuestion;
  selected: OptionLabel | null;
  correct: boolean;
  confidence: Confidence | null;
  /** Marcada con ☆ al responder (en el simulacro equivale a "con duda"). */
  marked: boolean;
  responseTimeMs: number;
  expectedTimeMs: number;
}

type Filter = "todas" | "falladas" | "duda" | "lentas" | SubjectCode;

const ORDER: SubjectCode[] = ["LC", "MA", "SC", "CN", "IN"];

function isDoubtful(a: SessionAnswer): boolean {
  return a.correct && (a.marked || a.confidence === "unsure" || a.confidence === "guess");
}

function isSlow(a: SessionAnswer): boolean {
  return a.selected !== null && classifyPace(a.responseTimeMs, a.expectedTimeMs) === "slow";
}

const MATCH: Record<"todas" | "falladas" | "duda" | "lentas", (a: SessionAnswer) => boolean> = {
  todas: () => true,
  falladas: (a) => !a.correct,
  duda: isDoubtful,
  lentas: isSlow,
};

const PROFILE_TEXT = {
  precipitado:
    "Respondes rápido y fallas: muchos de tus errores llegaron en menos de la mitad del tiempo sugerido. Lee el enunciado completo y descarta opciones antes de marcar.",
  lento:
    "Aciertas, pero vas lento: varias respuestas pasaron de 1,5 veces el tiempo sugerido. En el examen te quedarías sin tiempo; practica simulacros con cronómetro.",
  equilibrado: "Tu ritmo y tu precisión van parejos. Sigue así.",
} as const;

/** Precisión vs. velocidad: cruza tiempo de respuesta con acierto. */
function SpeedCard({ answers }: { answers: SessionAnswer[] }) {
  const answered = answers.filter((a) => a.selected !== null);
  const { counts, profile } = speedAccuracyProfile(
    answered.map((a) => ({ correct: a.correct, responseTimeMs: a.responseTimeMs, expectedTimeMs: a.expectedTimeMs })),
  );
  if (!profile) return null;
  const rows = [
    { label: "Rápidas", c: counts.fast },
    { label: "A tiempo", c: counts.normal },
    { label: "Lentas", c: counts.slow },
  ];
  return (
    <section className="card" aria-labelledby="velocidad">
      <h2 id="velocidad" className="text-lg font-semibold">
        Precisión vs. velocidad
      </h2>
      <p className={`mt-2 leading-relaxed ${profile === "equilibrado" ? "" : "text-warn"}`}>{PROFILE_TEXT[profile]}</p>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 font-medium">Ritmo</th>
            <th className="py-1 font-medium">Acertadas</th>
            <th className="py-1 font-medium">Falladas</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-border">
              <td className="py-1">{r.label}</td>
              <td className="py-1 text-ok">{r.c.correct}</td>
              <td className="py-1 text-bad">{r.c.wrong}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">Rápida: menos de la mitad del tiempo sugerido. Lenta: más de 1,5 veces.</p>
    </section>
  );
}

/** Revisión al terminar, filtrable por falladas, acertadas con duda, lentas o prueba. */
export function SessionReview({ answers, isMock }: { answers: SessionAnswer[]; isMock: boolean }) {
  const [filter, setFilter] = useState<Filter>(isMock ? "todas" : "falladas");
  const subjects = ORDER.filter((s) => answers.some((a) => a.question.subject === s));
  const chips: { id: Filter; label: string; n: number }[] = [
    { id: "todas", label: "Todas", n: answers.length },
    { id: "falladas", label: "Falladas", n: answers.filter(MATCH.falladas).length },
    { id: "duda", label: "Acertadas con duda", n: answers.filter(MATCH.duda).length },
    { id: "lentas", label: "Lentas", n: answers.filter(MATCH.lentas).length },
    ...(subjects.length > 1
      ? subjects.map((s) => ({ id: s, label: SUBJECT_NAMES[s] ?? s, n: answers.filter((a) => a.question.subject === s).length }))
      : []),
  ];
  const shown = answers.filter((a) =>
    filter in MATCH ? MATCH[filter as keyof typeof MATCH](a) : a.question.subject === filter,
  );

  return (
    <>
      <SpeedCard answers={answers} />
      {answers.length > 0 && (
        <section className="space-y-3" aria-labelledby="repaso">
          <h2 id="repaso" className="text-lg font-semibold">
            {isMock ? "Revisa tus respuestas" : "Vuelve sobre tus respuestas"}
          </h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar respuestas">
            {chips.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={filter === c.id}
                onClick={() => setFilter(c.id)}
                className={`min-h-9 rounded-full border px-3 text-sm ${
                  filter === c.id ? "border-primary bg-surface-2 font-semibold" : "border-border hover:bg-surface-2"
                }`}
              >
                {c.label} ({c.n})
              </button>
            ))}
          </div>
          {shown.length === 0 && <p className="text-sm text-muted">No hay respuestas con este filtro.</p>}
          {shown.map((a, i) => (
            <details key={a.question.questionId} className="card">
              <summary className="cursor-pointer font-medium">
                {a.correct ? "✓" : a.selected === null ? "–" : "✗"} {a.question.stem}
                {isDoubtful(a) && <span className="ml-2 text-xs text-warn">con duda</span>}
                {isSlow(a) && <span className="ml-2 text-xs text-muted">lenta</span>}
              </summary>
              <div className="mt-3">
                <QuestionCard
                  question={a.question}
                  index={i}
                  total={shown.length}
                  selected={a.selected}
                  revealed
                  onSelect={() => undefined}
                />
              </div>
            </details>
          ))}
        </section>
      )}
    </>
  );
}
