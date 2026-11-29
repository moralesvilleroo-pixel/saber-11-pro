"use client";
import { consistencyStreak, consistentDays, dayKey, MIN_DAILY_ANSWERS } from "@icfes/core";
import { useEffect, useState } from "react";
import { loadCycleDays } from "@/lib/study/habits";
import type { AttemptRecord } from "@/lib/study/types";

/** Racha por constancia: días con la sesión diaria cumplida o los repasos al día, no días con la app abierta. */
export function HabitStreak({ attempts, scope }: { attempts: readonly AttemptRecord[]; scope: string }) {
  const [cycles, setCycles] = useState<string[]>([]);
  useEffect(() => setCycles(loadCycleDays(scope)), [scope]);
  if (attempts.length === 0) return null;
  const today = dayKey(Date.now());
  const s = consistencyStreak([...consistentDays(attempts), ...cycles], today);
  return (
    <section className="card" aria-labelledby="constancia">
      <h2 id="constancia" className="text-lg font-semibold">
        Racha de constancia
      </h2>
      <p className="mt-2">
        <span className="text-3xl font-bold">{s.current}</span> {s.current === 1 ? "día seguido" : "días seguidos"}
        <span className="ml-3 text-sm text-muted">Mejor racha: {s.best}</span>
      </p>
      <p className={`mt-1 text-sm ${s.doneToday ? "text-ok" : "text-warn"}`}>
        {s.doneToday
          ? "Hoy ya cumpliste. ¡Bien!"
          : s.current > 0
            ? "Hoy te falta: completa la sesión diaria para no perder la racha."
            : "Empieza hoy: completa la sesión diaria."}
      </p>
      <p className="mt-2 text-xs text-muted">
        Cuenta un día cuando respondes al menos {MIN_DAILY_ANSWERS} preguntas de la sesión diaria o dejas en cero tus
        repasos pendientes.
      </p>
    </section>
  );
}
