"use client";

import { useEffect, useRef, useState } from "react";
import {
  MODE_KEY,
  PALETTE_KEY,
  PALETTES,
  applyTheme,
  isMode,
  isPalette,
  type PaletteId,
  type ThemeMode,
} from "@/lib/theme";

const MODES: { id: ThemeMode; label: string }[] = [
  { id: "sistema", label: "Sistema" },
  { id: "claro", label: "Claro" },
  { id: "oscuro", label: "Oscuro" },
];

function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // sin almacenamiento: el cambio dura hasta cerrar la página
  }
}

export function ThemePicker() {
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState<PaletteId>("enfoque");
  const [mode, setMode] = useState<ThemeMode>("sistema");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const p = localStorage.getItem(PALETTE_KEY);
      const m = localStorage.getItem(MODE_KEY);
      if (isPalette(p)) setPalette(p);
      if (isMode(m)) setMode(m);
    } catch {
      // se quedan los valores por defecto
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const choosePalette = (p: PaletteId) => {
    setPalette(p);
    save(PALETTE_KEY, p);
    applyTheme(p, mode);
  };
  const chooseMode = (m: ThemeMode) => {
    setMode(m);
    save(MODE_KEY, m);
    applyTheme(palette, m);
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-surface-2"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden className="flex">
          <span className="h-4 w-4 rounded-full bg-primary" />
          <span className="-ml-1.5 h-4 w-4 rounded-full border-2 border-surface bg-cta" />
        </span>
        Colores
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Elegir colores"
          className="absolute right-0 z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-3 shadow-lg"
        >
          <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Paleta</p>
          <ul className="mt-1 space-y-1">
            {PALETTES.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={palette === p.id}
                  onClick={() => choosePalette(p.id)}
                  className={`flex w-full items-center gap-3 rounded-lg border px-2 py-2 text-left ${
                    palette === p.id ? "border-primary bg-surface-2" : "border-transparent hover:bg-surface-2"
                  }`}
                >
                  <span aria-hidden className="flex shrink-0">
                    {p.swatch.map((c) => (
                      <span key={c} className="h-6 w-6 rounded-full border-2 border-surface first:ml-0 -ml-2" style={{ background: c }} />
                    ))}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{p.name}</span>
                    <span className="block text-xs text-muted">{p.hint}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 px-1 text-xs font-semibold uppercase tracking-wide text-muted">Modo</p>
          <div className="mt-1 grid grid-cols-3 gap-1" role="group" aria-label="Modo claro u oscuro">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => chooseMode(m.id)}
                className={`min-h-10 rounded-lg border text-sm ${
                  mode === m.id ? "border-primary bg-surface-2 font-semibold" : "border-border hover:bg-surface-2"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
