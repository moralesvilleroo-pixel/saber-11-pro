# apps/offline

Cliente sin conexión que comparten la app de Windows (`apps/desktop`) y la de Android (`apps/mobile`).
Es una página Vite + React que reutiliza los componentes y el motor de estudio de `apps/web`
(`SessionRunner`, `QuestionCard`, `ThemePicker`, `lib/study`) y trae **todo el banco** de `banco/lotes/`.

- `next/link` se cambia por un enlace con rutas hash (`src/shims/link.tsx`).
- Las cuentas y Supabase se cambian por avisos (`src/shims/noAccount.ts`): el progreso vive en el dispositivo
  (almacenamiento local del WebView), igual que la demo web.

```
pnpm --filter @icfes/offline dev     # http://localhost:5173
pnpm --filter @icfes/offline build   # dist/, lo usan Tauri y Capacitor
```
