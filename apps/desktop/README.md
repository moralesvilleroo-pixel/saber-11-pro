# apps/desktop

App de Windows con Tauri v2 (WebView2 + Rust). Muestra el cliente sin conexión de `apps/offline`,
con las 1063+ preguntas del banco dentro del instalador.

## Descarga directa
Descarga directa de la última versión: https://github.com/moralesvilleroo-pixel/saber-11-pro/releases/latest/download/saber11-pro-windows.exe
(la publica el mismo flujo al fusionar en `main`).

## Cómo se genera el instalador
En GitHub: **Actions > Apps (Windows y Android) > Run workflow**. Al terminar, el archivo
`saber11-pro-windows` trae el instalador `.exe` (NSIS, en español, sin permisos de administrador) y el `.msi`.

En un computador con Windows, Rust y Node 22:
```
pnpm install
pnpm --filter @icfes/core build
pnpm --filter @icfes/desktop icons    # íconos desde apps/web/public/icon.svg (no se guardan en el repo)
pnpm --filter @icfes/desktop exec tauri build
```

El instalador no está firmado con un certificado de código; Windows SmartScreen mostrará un aviso
("Más información > Ejecutar de todas formas") hasta que se compre uno.
