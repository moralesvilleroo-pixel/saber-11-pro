# apps/mobile

App de Android con Capacitor 8. Empaqueta el cliente sin conexión de `apps/offline`, así que comparte
pantallas, motor de estudio y banco con la web y con Windows.

## Descarga directa
Descarga directa de la última versión: https://github.com/moralesvilleroo-pixel/saber-11-pro/releases/latest/download/saber11-pro.apk
(la publica el mismo flujo al fusionar en `main`).

## Cómo se genera
En GitHub: **Actions > Apps (Windows y Android) > Run workflow**. El archivo `saber11-pro-android` trae:
- `saber11-pro-0.1.N-prueba.apk`: se instala directo en el teléfono (firmado con llave de depuración).
- `saber11-pro-0.1.N.aab`: para Google Play. Solo aparece si existen los secretos de firma:
  `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD`.

La carpeta `android/` se genera con `pnpm --filter @icfes/mobile prepare-android` y no se guarda en el repo.

## Google Play
Una cuenta personal nueva necesita una prueba cerrada con 12 evaluadores durante 14 días seguidos antes
de publicar (conviene reclutar 15-20). Con Play App Signing, Google guarda la llave final y la nuestra
es solo la de subida.
