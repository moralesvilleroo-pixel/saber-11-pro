"use client";
import { evidenceProgress } from "@icfes/core";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DemoRepository } from "@/lib/study/demoRepository";
import { EVIDENCE_NAMES, EVIDENCES_PER_SUBJECT } from "@/lib/study/evidenceNames";
import type { AttemptRecord } from "@/lib/study/types";
import { HabitStreak } from "./HabitStreak";
import { SUBJECT_NAMES } from "./QuestionCard";

const SHOWN = 5;

function trendText(t: number | null): { text: string; tone: string } | null {
  if (t === null) return null;
  const pts = Math.round(t * 100);
  if (pts >= 5) return { text: `↑ ${pts} pts esta semana`, tone: "text-ok" };
  if (pts <= -5) return { text: `↓ ${-pts} pts esta semana`, tone: "text-bad" };
  return { text: "= estable esta semana", tone: "text-muted" };
}

/** Evolución por evidencia: las más débiles, cómo van y cuánto Puntaje Global podrían sumar. */
export function EvidenceInsights({ attempts, rescueHref }: { attempts: readonly AttemptRecord[]; rescueHref: string }) {
  const rows = useMemo(
    () => evidenceProgress(attempts, EVIDENCES_PER_SUBJECT, Date.now()).filter((e) => e.potentialGain > 0),
    [attempts],
  );
  if (attempts.length === 0) return null;
  const top = rows.slice(0, SHOWN);
  return (
    <section className="card" aria-labelledby="evidencias">
      <h2 id="evidencias" className="text-lg font-semibold">
        Dónde puedes subir más
      </h2>
      {top.length === 0 ? (
        <p className="mt-2 text-sm">Dominas todo lo que has practicado. Avanza con preguntas nuevas.</p>
      ) : (
        <ul className="mt-3 space-y-3" role="list">
          {top.map((e) => {
            const trend = trendText(e.trend);
            const pct = Math.round(e.mastery * 100);
            return (
              <li key={e.evidenceId} className="border-t border-border pt-3 first:border-0 first:pt-0">
                <p className="text-sm font-medium leading-snug">{EVIDENCE_NAMES[e.evidenceId] ?? e.evidenceId}</p>
                <p className="mt-1 text-xs text-muted">
                  {SUBJECT_NAMES[e.subject] ?? e.subject} · acertaste {e.correct} de {e.attempts}
                  {trend && <span className={`ml-2 ${trend.tone}`}>{trend.text}</span>}
                </p>
                <div className="mt-1 flex items-center gap-3">
                  <div className="h-2 flex-1 rounded-full bg-surface-2" aria-hidden="true">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs">Dominio {pct} %</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-ok">
                  Hasta +{e.potentialGain < 1 ? e.potentialGain.toFixed(1).replace(".", ",") : Math.round(e.potentialGain)}{" "}
                  puntos de Puntaje Global si la dominas
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <Link href={rescueHref} className="btn-primary mt-4 inline-block">
        Sesión de rescate antes del simulacro
      </Link>
      <p className="mt-2 text-xs text-muted">
        Estimación: supone que cada evidencia pesa igual dentro de su prueba y usa los pesos oficiales del Puntaje Global.
      </p>
    </section>
  );
}

/** Versión para la demo y la app sin conexión: racha y evidencias con el progreso de este dispositivo. */
export function DemoEvidenceInsights({ rescueHref }: { rescueHref: string }) {
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  useEffect(() => {
    let cancelled = false;
    void new DemoRepository([]).loadProgress().then((p) => {
      if (!cancelled) setAttempts(p.attempts);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <>
      <HabitStreak attempts={attempts} scope="demo" />
      <EvidenceInsights attempts={attempts} rescueHref={rescueHref} />
    </>
  );
}
