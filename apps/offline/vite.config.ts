import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { THEME_BOOT_SCRIPT } from "../web/src/lib/theme";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** Aplica la paleta guardada antes de pintar, igual que en la web. */
const themeBoot = (): Plugin => ({
  name: "theme-boot",
  transformIndexHtml: () => [{ tag: "script", children: THEME_BOOT_SCRIPT, injectTo: "head-prepend" }],
});

// Cliente sin conexión para escritorio (Tauri) y Android (Capacitor). Reutiliza los componentes de
// apps/web; las piezas que dependen de Next o de Supabase se cambian por equivalentes locales.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), themeBoot()],
  resolve: {
    alias: [
      { find: /^next\/link$/, replacement: here("./src/shims/link.tsx") },
      { find: /^server-only$/, replacement: here("./src/shims/empty.ts") },
      { find: /^@\/lib\/supabase\/client$/, replacement: here("./src/shims/noAccount.ts") },
      { find: /^@\/lib\/study\/accountRepository$/, replacement: here("./src/shims/noAccount.ts") },
      { find: /^@\//, replacement: here("../web/src/") },
    ],
  },
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 4000 },
});
