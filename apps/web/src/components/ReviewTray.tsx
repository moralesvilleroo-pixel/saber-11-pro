"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadMarks } from "@/lib/study/marks";

/** Bandeja de repaso: acceso directo a las preguntas marcadas y a los errores recientes. */
export function ReviewTray({ basePath, scope }: { basePath: string; scope: string }) {
  const [marked, setMarked] = useState<number | null>(null);
  useEffect(() => setMarked(loadMarks(scope).length), [scope]);

  return (
    <section aria-labelledby="bandeja" className="space-y-2">
      <h2 id="bandeja" className="text-lg font-semibold">
        Bandeja de repaso
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2" role="list">
        <li>
          <Link href={`${basePath}?modo=marcadas`} className="card block h-full transition-colors hover:border-primary">
            <span className="block font-semibold text-primary">
              ★ Preguntas marcadas{marked !== null ? ` (${marked})` : ""}
            </span>
            <span className="mt-1 block text-sm text-muted">Las que marcaste con ☆ mientras estudiabas.</span>
          </Link>
        </li>
        <li>
          <Link href={`${basePath}?modo=errores`} className="card block h-full transition-colors hover:border-primary">
            <span className="block font-semibold text-primary">✗ Errores recientes</span>
            <span className="mt-1 block text-sm text-muted">Lo que fallaste en los últimos 14 días, para reintentarlo.</span>
          </Link>
        </li>
      </ul>
    </section>
  );
}
