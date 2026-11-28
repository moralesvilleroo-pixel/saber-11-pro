export const PALETTES = [
  { id: "enfoque", name: "Enfoque profundo", hint: "Lectura larga y simulacros", swatch: ["#1D4ED8", "#4F46E5"] },
  { id: "gamificacion", name: "Gamificación", hint: "Rachas y práctica diaria", swatch: ["#0F766E", "#EA580C"] },
  { id: "rendimiento", name: "Alto rendimiento", hint: "Cronómetro y analítica", swatch: ["#312E81", "#0284C7"] },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];
export type ThemeMode = "sistema" | "claro" | "oscuro";

export const PALETTE_KEY = "s11-paleta";
export const MODE_KEY = "s11-modo";

export function isPalette(v: string | null): v is PaletteId {
  return PALETTES.some((p) => p.id === v);
}

export function isMode(v: string | null): v is ThemeMode {
  return v === "sistema" || v === "claro" || v === "oscuro";
}

/** Aplica la paleta y el modo al elemento <html>. */
export function applyTheme(palette: PaletteId, mode: ThemeMode): void {
  const el = document.documentElement;
  el.dataset.palette = palette;
  if (mode === "sistema") delete el.dataset.theme;
  else el.dataset.theme = mode === "oscuro" ? "dark" : "light";
}

/**
 * Script en línea que corre antes de pintar la página, para que no se vea un destello
 * con la paleta por defecto. Se mantiene corto y sin dependencias.
 */
export const THEME_BOOT_SCRIPT = `try{var p=localStorage.getItem("${PALETTE_KEY}"),m=localStorage.getItem("${MODE_KEY}"),d=document.documentElement;if(p==="enfoque"||p==="gamificacion"||p==="rendimiento")d.dataset.palette=p;if(m==="claro")d.dataset.theme="light";else if(m==="oscuro")d.dataset.theme="dark";}catch(e){}`;
