# Estado del proyecto

Registro vivo. Actualizar al cierre de cada Pull Request.

## Mejoras de estudio, grupo 1 (2026-11-28)

Osman pidió 13 mejoras de UX, FSRS-6 y simulacros; se entregan en PR pequeños por grupos.

### Hecho
- **Diagnóstico relámpago** (`?modo=relampago`): 5 preguntas, una por prueba, con b ≈ 0
  (`buildQuickDiagnostic` en core). Al final muestra el mapa de brechas, el estimado de PG y una invitación a
  crear cuenta o hacer el diagnóstico completo. Es el botón principal de la portada y el primero del menú.
  Se guarda como sesión `diagnostic` (sin cambios de esquema).
- **Modo enfocado**: mientras se responde, `html[data-focus=on]` oculta la barra superior y el pie (`.site-chrome`),
  en la web y en las apps.
- **Atajos de teclado**: A–D o 1–4 eligen opción; tras la respuesta, 1–4 califican en la sesión diaria; Enter o →
  avanzan (con la calificación sugerida en la diaria). Se ignoran en campos de texto y con modificadores.

### Hecho (grupo 2)
- **Medidor de confianza**: fuera del simulacro, tras elegir opción se pide Seguro/Dudo/Adiviné (teclas Z/X/C)
  antes de mostrar la solución. `capRatingByConfidence` (core): acierto adivinado → 1, con duda → máx. 2, aunque el
  estudiante elija más alto (PRD 2.2 actualizado). No se guarda la confianza en la base: queda en la calificación.
- **Bandeja de repaso** (`ReviewTray` en demo, inicio y app): `?modo=marcadas` y `?modo=errores` (último intento
  fallido en 14 días, máx. 30), como sesión diaria con FSRS-6. Botón ☆ Marcar (tecla M) en toda pregunta, también
  en simulacro. Las marcas viven en el dispositivo (`lib/study/marks.ts`, por cuenta), no se sincronizan.
- e2e del demo cubre confianza, marcadas, errores y diagnóstico relámpago.

### Hecho (grupo 3)
- **Ritmo por pregunta**: "Ritmo: m:ss de m:ss sugeridos" (tiempo estimado de la pregunta; en simulacro
  `MOCK_SECONDS_PER_ITEM` ≈ 107 s), en color de alerta pasado 1,5x.
- **Alerta de racha de fallos**: 4 errores seguidos (fuera del simulacro) sugieren pausa o cambiar de prueba
  (`trailingErrorStreak`).
- **Precisión vs. velocidad** al terminar (`speedAccuracyProfile` en core: precipitado / lento / equilibrado).
- **Revisión filtrable** (`SessionReview`): Todas, Falladas, Acertadas con duda (confianza Dudo/Adiviné o ☆ marcada,
  que en el simulacro hace de "duda"), Lentas y por prueba.

### Hecho (grupo 4)
- Tipos de error: `classifyDistractor` (core, `item-bank/errorTags.ts`) traduce el `distractor_diagnosis` de
  cada distractor (en la base viaja como `distractor_type`) a 8 etiquetas fijas (`ERROR_TAGS`): dato no
  sustentado, salto lógico, gráfica o tabla, procedimiento, lectura parcial, interpretación, gramática,
  confusión de conceptos. Clasificación por reglas, sin columnas nuevas. Al revelar, cada distractor muestra
  "Trampa: …" y la revisión final agrupa "Tus errores más frecuentes".
- Evolución por evidencia: `evidenceProgress` (core) da dominio, aciertos, cambio frente a hace 7 días y
  ganancia posible en Puntaje Global (llevar la evidencia a 0,85; supone evidencias de igual peso dentro de la
  prueba y usa los pesos 3/1 sobre 13). Tarjeta "Dónde puedes subir más" en /inicio, /demo y la app sin conexión.
- Sesión de rescate (`?modo=rescate`): `buildRescueSession` toma ~60 % tarjetas FSRS con recuperabilidad < 0,9
  (la menor primero) y completa con preguntas nuevas de las evidencias con más ganancia; 15 preguntas,
  intercalando pruebas. Se guarda como sesión diaria.

### Hecho (grupo 5)
- Resistencia progresiva (`session/endurance.ts`): nivel 1 = un cuarto en una sesión (`escala=cuarto`), nivel 2 =
  la mitad en dos sesiones con pausa de 5 min (`escala=media`), nivel 3 = completo en dos sesiones con pausa de
  15 min (`escala=completo` o sin escala). `splitMockExam` reparte preguntas y tiempo. Cada sesión tiene su
  cronómetro; entre ambas hay una pausa controlada (cuenta regresiva, sin ver respuestas; al terminar arranca la
  segunda). El intro del simulacro muestra la escalera y sugiere el siguiente nivel; un nivel cuenta como hecho
  si se respondió al menos la mitad (guardado por cuenta en este dispositivo, `s11-simulacros-*`).
- Racha por constancia: un día cuenta si hubo al menos 10 respuestas de sesión diaria (derivado de los intentos,
  que sí se sincronizan) o si al cerrar una sesión diaria no quedó ningún repaso vencido (`s11-ciclos-*`). Si hoy
  aún no se cumple, la racha sigue viva con lo de ayer. Tarjeta en /inicio, /demo y la app sin conexión, y línea
  en el resumen de la sesión diaria.

### Siguiente
- Las 13 mejoras están entregadas. Pendiente del usuario: secretos del keystore Android y cuenta de Play Console.

## Arreglo: "Invalid supabaseUrl" en producción (2026-11-28)

### Hecho
- `lib/env.ts` valida las variables públicas: la URL debe ser `https://<ref>.supabase.co` (si falta o está mal,
  usa la del proyecto, que es pública) y la llave debe ser pública (`sb_publishable_` o JWT con rol `anon`).
  Acepta comillas, espacios, `/rest/v1` y las dos variables intercambiadas. Una llave `service_role` o
  `sb_secret_` nunca se usa en el cliente.
- `proxy.ts` usa la misma validación y no tumba la página si Supabase no responde (antes daba ERR_INVALID_RESPONSE).
- Flujo "Verificar web" (manual): comprueba desde GitHub que `/inicio` redirige a `/ingresar` (cuentas activas).

## Arreglo: registro colgado en "Creando..." (2026-11-28)

### Hecho
- Registro, ingreso, nueva contraseña y correo del acudiente atrapan los errores de conexión (variables de
  Supabase sin configurar, URL mal escrita, sin internet). Antes el botón se quedaba en "Creando..." para siempre;
  ahora muestra un mensaje claro (`connectionErrorMessage` en `lib/supabase/client.ts`).

### Recordatorio
- `NEXT_PUBLIC_*` se incrustan al compilar: después de cambiar variables en Vercel hay que hacer Redeploy de
  Production (no del Preview).

## Semanas 5-6 - Apps de Windows y Android (2026-11-28)

### Hecho
- `apps/offline`: cliente sin conexión (Vite + React) que reutiliza `SessionRunner`, `QuestionCard`,
  `ThemePicker` y `lib/study` de la web, con **todo el banco** dentro (1063 preguntas). Rutas hash, sin cuentas;
  el progreso se guarda en el dispositivo como en la demo web. Paletas y modo oscuro incluidos.
- `apps/desktop`: Tauri v2 que empaqueta `apps/offline`. Instalador NSIS en español (por usuario, sin
  administrador) y MSI. CSP estricta; las gráficas siguen como `<img>` con data URI.
- `apps/mobile`: Capacitor 8 que empaqueta `apps/offline`. `scripts/prepare-android.mjs` crea `android/`,
  copia la web, pone los íconos (desde `apps/web/public/icon.svg`) y agrega versión y firma por variables.
- `.github/workflows/apps.yml` ("Apps (Windows y Android)"): genera `.exe`/`.msi`, APK de prueba y, si existen
  los secretos `ANDROID_KEYSTORE_*`, el AAB firmado para Google Play.
- Al fusionar en `main` (o correrlo a mano) el mismo flujo publica una **Release** con nombres fijos, así el
  enlace de descarga directa no cambia: `releases/latest/download/saber11-pro.apk` y `saber11-pro-windows.exe`.
- `bankFromLotes.ts`: conversión de lotes a preguntas sin APIs de servidor, compartida por la demo y las apps.

### Decisiones
- **Capacitor en lugar de Expo** para Android: reutiliza la misma interfaz web (una sola base de pantallas para
  web, Windows y Android) en vez de reescribirla en React Native. Expo quedaba sin código todavía.
- **Progreso en el almacenamiento local del WebView** (igual que la demo) en esta primera versión. SQLite
  (`supabase/sqlite/local_schema.sql`) y la sincronización con cuenta quedan para cuando las cuentas estén activas.
- Íconos y carpeta `android/` se generan en CI y no se guardan en el repo (regla de repo liviano).
- El instalador de Windows no tiene certificado de firma de código: SmartScreen muestra un aviso.

### Pendiente
- [ ] Crear la llave de subida de Android y los secretos `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
      `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` para generar el AAB.
- [ ] Cuenta de Google Play Console y 12+ evaluadores para la prueba cerrada de 14 días.
- [ ] Inicio de sesión y sincronización con la cuenta dentro de las apps.

### Siguiente paso
Probar el APK y el .exe del flujo "Apps", luego conectar cuentas y sincronización en las apps.

## Tres paletas de color con selector (2026-11-28)

### Hecho
- Botón **Colores** en la barra superior de la web: elige entre las paletas Enfoque profundo (por defecto),
  Gamificación y Alto rendimiento, y el modo Sistema, Claro u Oscuro. Se guarda en el navegador
  (`s11-paleta`, `s11-modo`) y un script corto en `<head>` lo aplica antes de pintar, sin destellos.
- Los colores viven en `apps/web/src/app/globals.css` como variables por `data-palette` y `data-theme`.
  Nuevas variables: `--accent` (rachas, gráficos) y `--cta` (botón principal).

### Decisiones
- Se usan los colores exactos del dueño. Los de estado (éxito, error, advertencia) se oscurecen lo justo,
  solo cuando se usan como texto, para llegar a contraste 4.5:1. En Gamificación el botón principal usa el teal y el
  naranja queda para rachas y logros, porque texto blanco sobre ese naranja no se lee bien.
- Modo oscuro con fondos #0B1120 (Enfoque y Alto rendimiento) y #121212 (Gamificación), con colores desaturados.

### Siguiente paso
Semanas 5-6 (Prompt 6): instalador de Windows con Tauri v2 y app Android con Expo.

## Preguntas con gráficas: Sociales y Lectura Crítica (2026-11-28)

### Hecho
- 35 preguntas de Sociales (`2026-11-lote-029-sociales-graficas`) sobre 11 contextos con gráficas: barras,
  líneas, barras apiladas, mapa esquemático de una cuenca, caricatura de opinión, tablas y debates.
- 28 preguntas de Lectura Crítica (`2026-11-lote-030-lectura-graficas`): infografías con gráficas,
  tira cómica, gráfica con eje que no empieza en cero, dos fuentes contrastadas, microrrelato y textos
  argumentativos y expositivos.
- **Banco total: 1063 preguntas** (IN 226, CN 220, LC 232, MA 183, SC 202).

### Decisiones
- El dueño compartió dos guías comerciales escaneadas (Lectura Crítica y Sociales). Se usaron solo como
  referencia de estilo (casos largos con varios actores, infografías, fuentes contrastadas); ninguna
  pregunta copia ni parafrasea esas guías. Datos, lugares y personas son ficticios y se dice en el contexto.
- Nuevo generador de gráficas SVG (barras, líneas, apiladas) de menos de 4 KB, fuera del repo.
- «Cargar a Supabase» con aplicar falló (run #6) porque el secreto `SUPABASE` tenía la conexión directa
  (solo IPv6). Debe usar la cadena del Session pooler (`pooler.supabase.com`). El modo probar no se conecta.

### Siguiente paso
Fusionar este PR, cambiar el secreto `SUPABASE` por la cadena del Session pooler y correr "Cargar a Supabase"
con aplicar. Después: semanas 5-6 (Prompt 6).

## Banco de 1000 preguntas - Lectura Crítica y cierre (2026-11-28)

### Hecho
- 194 preguntas originales de Lectura Crítica en `banco/lotes/2026-11-lote-024` a `-027`: literarios 59
  (cuentos, poemas, teatro, fábula), informativos 55 (columnas, divulgación, reseña, carta de lector),
  filosóficos 40 (Aristóteles, Rawls, Descartes y Hume, Platón, Kant, Epicuro, San Agustín, Popper) y
  discontinuos 40 (tiras cómicas en SVG, infografías, afiches, horarios, etiquetas, cuadros comparativos).
  Por competencia: local 48 (25 %), global 78 (40 %), reflexión 68 (35 %). Dificultad: bajo 40, medio 80, alto 74.
- 39 preguntas de Ciencias Naturales centradas en indagación (`2026-11-lote-028`) para cerrar la meta.
- **Banco total: 1000 preguntas** (IN 226, CN 220, LC 204, MA 183, SC 167).

### Decisiones
- Todos los textos son originales; los de filosofía son divulgación escrita para la prueba a partir de ideas
  de dominio público, y lo dicen al final del texto. Personas, productos y datos de los textos son ficticios.
- Las tiras cómicas son SVG generados (globos y personajes simples) de menos de 4 KB.

### Siguiente paso
Fusionar #7, #8, #9 y #10 en orden y correr "Cargar a Supabase". Después: semanas 5-6 (Prompt 6).

## Banco de 1000 preguntas - Lote de Matemáticas (2026-11-28)

### Hecho
- 173 preguntas originales de Matemáticas en `banco/lotes/2026-11-lote-019` a `-023`:
  álgebra 27, estadística y probabilidad 39, geometría 33, funciones 29 y situaciones cotidianas 45
  (recibos, cuotas, cambio de moneda, horarios, etiquetas, votaciones, planos).
  Por competencia: interpretación 58 (34 %), formulación 72 (42 %), argumentación 43 (25 %).
  Por dificultad: bajo 39, medio 77, alto 57. Componente: ALG 54, EST 39, GEO 34, contexto genérico 46.
- Cada cálculo se verificó con `assert` en el generador (fuera del repo) antes de escribir el JSON.
- Las gráficas son SVG inline de menos de 4 KB con `<title>` y `aria-label`.
- Banco total: 767 preguntas (IN 226, MA 183, CN 181, SC 167, LC 10).

### Decisiones
- Los datos de población, desempleo y votaciones son ficticios y lo dicen en el contexto.

### Siguiente paso
Lectura Crítica (~200) para llegar a unas 1000.

## Banco de 1000 preguntas - Lote de Ciencias Naturales (2026-11-28)

### Hecho
- 181 preguntas originales de Ciencias Naturales en `banco/lotes/2026-11-lote-014` a `-018`:
  química 53, biología 47, física 44, CTS 16 y un lote de indagación de 21 que mezcla componentes.
  Por competencia: uso del conocimiento 57, explicación 64, indagación 60. Por dificultad: bajo 29, medio 91, alto 61.
- Todas las preguntas de cálculo (estequiometría, Ohm, cinemática, energía, densidad, Boyle) se verificaron a mano.
- El demo suma Sociales (lote 010) y Biología (lote 015): con las cinco pruebas, el diagnóstico del demo ya
  muestra el Puntaje Global proyectado.
- Banco total: 594 preguntas (IN 226, CN 181, SC 167, LC 10, MA 10).

### Siguiente paso
Matemáticas (~190) y Lectura Crítica (~200) para llegar a 1000.

## Banco de 1000 preguntas - Lote de Sociales y Ciudadanas (2026-11-28)

### Hecho
- 167 preguntas originales de Sociales y Ciudadanas en `banco/lotes/2026-11-lote-010` a `-013`:
  pensamiento social (Estado, ramas del poder, mecanismos de participación y protección, historia y
  geografía de Colombia), interpretación de perspectivas y fuentes, y pensamiento sistémico.
  Por competencia: SC.PSO 66, SC.PER 60, SC.SIS 41. Por dificultad: bajo 35, medio 78, alto 54.
- Banco total: 413 preguntas (IN 226, SC 167, LC 10, MA 10).

### Decisiones
- Las fuentes "primarias" de las preguntas (cartas, discursos, titulares) son recreaciones ficticias
  marcadas como tales; los datos de las tablas son ficticios o aproximados y lo dicen en el título.
- Los datos institucionales (tutela de 10 días, revocatoria solo para alcaldes y gobernadores, Fiscalía en la
  rama judicial, voto programático) siguen la Constitución de 1991 y la Ley 134 de 1994.

### Siguiente paso
Ciencias Naturales (~230); luego completar Matemáticas (~185) y Lectura Crítica (~150).

## Banco de 1000 preguntas - Lote de Inglés (2026-11-28)

Meta acordada: 1000 preguntas en total, Inglés primero; el resto se reparte como el examen real
(LC 41, MA 50, SC 50, CN 58, IN 55 de 254): unas 160 LC, 195 MA, 195 SC, 230 CN y 220 IN.

### Hecho
- 226 preguntas originales de Inglés en `banco/lotes/2026-11-lote-003` a `-009` (una por parte):
  Parte 1: 24 (A-/A1/A2), Parte 2: 25, Parte 3: 24, Parte 4: 40 (8 textos con 5 espacios),
  Parte 5: 35 (7 textos), Parte 6: 24 (4 textos B1), Parte 7: 54 (9 textos B1/B+ con 6 espacios).
  Banco total: 246 preguntas (IN 226, LC 10, MA 10).
- Contenido en inglés; diagnóstico de cada distractor y retroalimentación en español. La clave queda
  repartida en A-D por igual dentro de cada lote.
- El demo incluye las partes 1, 3 y 5 de Inglés. `QuestionCard` marca con `lang="en"` el texto en inglés
  (lectores de pantalla).

### Decisiones
- **Formato de 4 opciones en todas las partes**: el validador exige A-D. Las partes 1 y 2 (que en el examen
  usan listas de 8 palabras o lugares) se adaptan a 4 opciones con un distractor del mismo campo semántico.
- **Dificultad por nivel MCER**: A-/A1 bajo, A2 medio, B1/B+ alto (b = -1.2 / 0 / 1.3, c = 0.25).
- **Textos con contexto colombiano** (Tatacoa, Caño Cristales, La Guajira, Boyacá), escritos desde cero.
  Ninguno viene de cuadernillos del Icfes ni de exámenes de Cambridge.
- Los scripts que generan los lotes están fuera del repo; la fuente de verdad son los JSON de `banco/lotes`.

### Pendiente
- [ ] Sociales y Ciudadanas, Ciencias Naturales, y completar Matemáticas y Lectura Crítica (~754 preguntas).
- [ ] Correr "Cargar a Supabase" para subir el lote de Inglés.
- [ ] Calibrar a, b y c con respuestas reales cuando haya datos.

### Siguiente paso
Lotes de Sociales y Ciudadanas y de Ciencias Naturales (con ellas ya hay Puntaje Global proyectado).

## Semanas 3-4 - MVP web no comercial (2026-11-28)

### Hecho
- `apps/web`: Next.js 16 + Tailwind 4 + PWA (manifiesto, íconos SVG y service worker mínimo).
  Páginas: inicio público, demo sin cuenta, registro, ingreso, recuperación de contraseña, panel,
  sesión de estudio, autorización del acudiente, Política de Tratamiento de Datos y formulario ARCO.
- Estudio en el navegador con `@icfes/core`: sesión diaria 40/40/20 con FSRS-6 y calificación
  ajustable, diagnóstico (hasta 45 preguntas) y simulacro cronometrado (completo, `media` o `cuarto`).
  Retroalimentación de las cuatro opciones tras cada respuesta; en el simulacro, al final.
- Progreso con cuenta: cola local + `sync_offline_batch`; puntajes en `user_theta_estimates`.
- `packages/core`: `session/sessionBuilder.ts` (`buildDiagnostic`, `buildMockExam`, `estimateAreaScores`,
  `evidenceMasteryFromAttempts`) y `sync/fsrsRow.ts` (tarjeta ↔ fila). 72 pruebas en total.
- Migración `0003_consentimiento_y_theta.sql`: `request/get/verify_parental_consent` (solo service_role,
  token de 256 bits guardado como SHA-256, reenvío limitado, evidencia de IP y navegador) e inserción de
  estimaciones propias. Pruebas en `supabase/tests/02_consent_theta.sql`; el flujo "Cargar a Supabase" la aplica.
- Prueba e2e del demo con Playwright (`apps/web/e2e/demo.e2e.mjs`) y job `web` en CI.
- `docs/DESPLIEGUE_WEB.md`: Vercel, variables, URLs de Auth y plantillas de correo en español.

### Decisiones
- **Autorización parental en rutas `/api` de la web** (servidor, service_role) en lugar de una Edge Function:
  se despliega con la web, sin Supabase CLI. El correo sale por el mismo SMTP de Brevo.
- **Modo demo** con las preguntas del banco incluidas en la página y progreso solo en el navegador:
  permite probar sin cuenta y sin tratar datos personales.
- **Puntaje Global solo con las cinco pruebas**: con menos, se muestran puntajes por prueba.
  Con menos de 15 respuestas, la estimación se acota a 20-80 y se marca como preliminar.
- **Gráficas como `<img>` con data URI**: un SVG así no puede ejecutar scripts.
- **Plantillas de Auth con `token_hash`** (`/auth/confirm`): el enlace sirve en otro dispositivo.

### Pendiente
- [ ] Correr "Cargar a Supabase" (aplica 0003), crear el proyecto en Vercel y configurar Auth (ver `docs/DESPLIEGUE_WEB.md`).
- [ ] Definir el responsable del tratamiento (`NEXT_PUBLIC_RESPONSABLE_*`) y revisar la política con un abogado.
- [x] Inglés: 226 preguntas (ver la sección del banco). Faltan SC y CN para el Puntaje Global.
- [ ] Probar con estudiantes reales y ajustar.

### Siguiente paso
Semanas 5-6 (Prompt 6): instalador de Windows con Tauri v2 y prueba cerrada en Google Play, y ampliar el banco.

## Prompt 5 - Banco de preguntas originales (2026-11-28, cerrado)

### Hecho
- `docs/MBE_TAXONOMIA.json` completo con la Guía de Orientación Saber 11 2026: afirmaciones y evidencias
  de las cinco pruebas (86 evidencias), pesos por competencia, partes de Inglés y niveles MCER.
  `supabase/seed.sql` regenerado.
- `packages/core/src/item-bank/itemSchema.ts`: `GeneratedItemSchema` y `validateBatch` (clave única,
  diagnóstico y feedback en cada opción, evidencia de la misma prueba, longitudes balanceadas, b de TRI
  coherente con la dificultad, SVG seguro de máximo 4 KB, ids y enunciados no repetidos). 14 pruebas nuevas.
- `scripts/build-questions-sql.mjs`: valida `banco/lotes/*.json` y genera `supabase/questions/*.sql`
  (idempotente, `on conflict do nothing`). `--check` corre en CI.
- Lotes 001 (10 de Lectura Crítica) y 002 (10 de Matemáticas), 100 % originales.
- `docs/PROMPT_5_GENERADOR.md`: prompt actualizado y flujo para nuevos lotes.
- `scripts/apply-supabase.sh` y flujo manual "Cargar a Supabase": aplica migraciones pendientes,
  semilla, festivos y preguntas desde GitHub, sin copiar SQL desde el teléfono. Probado en Postgres local.
- `scripts/test-db.sh` carga también el banco (dos veces, para comprobar idempotencia).

### Decisiones
- **Inglés** no tiene afirmaciones oficiales: sus 7 partes se usan como evidencias `IN.E1`..`IN.E7`.
- **Competencias de Lectura Crítica** con los nombres de proceso de la guía; el de la infografía queda en `infografia_name`.
- **Los lotes JSON son la fuente de verdad**; el SQL de `supabase/questions/` se genera y no se edita a mano.
- **Migraciones en el flujo de carga**: cada una se detecta por lo que crea; una migración sin regla
  de detección detiene el flujo para no aplicarla dos veces.

### Pendiente
- [ ] Crear el secreto `SUPABASE_DB_URL` en GitHub y correr "Cargar a Supabase" (probar, luego aplicar).
- [ ] Revisión humana de los 20 ítems antes de mostrarlos a estudiantes.
- [ ] Más lotes: SC, CN e IN.

### Siguiente paso
Hecho en semanas 3-4 (arriba).

## Semana 2 - Núcleo matemático y semilla del banco (cerrada)

### Hecho
- 2026-11-28 · `spaced-repetition/fsrs6.ts`: FSRS-6 completo (21 parámetros por defecto, estados
  Learning/Review/Relearning con pasos 1 y 10 min de aprendizaje y 10 min de reaprendizaje, repasos
  del mismo día). Las pruebas reproducen 6 escenarios generados con `py-fsrs` 6.x
  (`test/fixtures/fsrs6-reference.json`, script generador al lado).
- 2026-11-28 · `getDynamicTargetRetention`: 0,88 con más de 90 días, 0,94 en los últimos 21, lineal entre ambos.
- 2026-11-28 · `scoring/irt3pl.ts`: P(θ) 3PL, información de Fisher, estimador de máxima verosimilitud
  acotado [-4, 4] con error estándar y `thetaToIcfesScore` (50 + 10θ, entero 0-100).
- 2026-11-28 · `scoring/marginalImpact.ts`: `calculateMarginalImpact` (+5 y +10 por prueba, tope 100, exentos de Inglés).
- 2026-11-28 · `planner/adaptivePlanner.ts`: `buildDailyPlan` 40/40/20 con cascada de cupos, prioridad
  (1 − dominio) × impacto en el Puntaje Global, intercalado sin dos preguntas seguidas de la misma prueba.
- 2026-11-28 · `spaced-repetition/rating.ts`: `suggestRating` según acierto y tiempo.
- 2026-11-28 · Migración `0002_fsrs_step.sql`: columna `step` en `user_card_fsrs_state` y `sync_offline_batch`
  la acepta; espejo SQLite en versión 2.
- 39 pruebas Vitest; `pnpm typecheck` ahora también revisa las pruebas.

### Decisiones
- **Sin "fuzz" en FSRS**: los intervalos son deterministas para poder probarlos y para que web, Windows y
  Android den el mismo resultado. Si se quiere dispersar la carga diaria, se agrega después con una semilla.
- **Escala ICFES aproximada**: el Icfes no publica su transformación θ → 0-100; se usa 50 + 10θ como indica el plan.
- **Estimador TRI por rejilla + sección áurea** en vez de Newton-Raphson: la verosimilitud 3PL puede tener
  varios máximos y Newton puede divergir con pocos ítems.
- **Evidencias sin datos** se asumen con dominio 0,5 en el planificador.
- **El refuerzo usa una pregunta distinta** de la que se falló, de la misma evidencia.

### Pendiente de la semana 2
- [ ] Aplicar `supabase/migrations/0002_fsrs_step.sql` en Supabase (lo hace el flujo "Cargar a Supabase").
- [x] 2026-11-28 · Taxonomía completa y primeros 20 ítems (ver Prompt 5).

### Siguiente paso
Hecho en el Prompt 5 (arriba).

## Semana 1 - Base en GitHub y Supabase (cerrada)

### Hecho
- 2026-11-27 · Monorepo Turborepo + pnpm (`package.json`, `turbo.json`, `tsconfig.base.json`).
- 2026-11-27 · `CLAUDE.md`, `docs/PRD_PEDAGOGIA.md` y este archivo.
- 2026-11-27 · `packages/core` inicial: esquemas Zod y cálculo del Puntaje Global (5 pruebas Vitest).
- 2026-11-27 · Migración `supabase/migrations/0001_initial_schema.sql`: perfiles con consentimiento
  parental, `parental_consents`, `arco_requests` con plazos hábiles, taxonomía MBE, `questions`,
  FSRS, sesiones, intentos, estimaciones θ, RLS, `sync_offline_batch` y `get_questions_since`.
  Probada en Postgres 16 con `scripts/test-db.sh` (RLS, consentimiento, idempotencia del sync).
- 2026-11-27 · Espejo offline `supabase/sqlite/local_schema.sql` (validado en SQLite 3.53).
- 2026-11-27 · `docs/MBE_TAXONOMIA.json` con pruebas, competencias y componentes tomados de las
  cinco infografías oficiales; `scripts/generate-seed.mjs` genera `supabase/seed.sql`.
- 2026-11-27 · CI en GitHub Actions: Vitest de core y pruebas SQL contra Postgres.

### Decisiones
- **Edad conservadora**: con solo `birth_year`, se trata como menor a quien cumple 18 este año.
  Evita tratar datos de menores sin autorización; el costo es pedir consentimiento a algunos adultos
  de 18. Revisar si se pide fecha de nacimiento completa en el registro.
- **`birth_year` no editable por el cliente**: impide que un menor se declare adulto; se corrige por ARCO.
- **Bloqueo de datos de estudio hasta consentimiento**: RLS y `can_process_data()` impiden crear sesiones,
  intentos o estados FSRS (y leer preguntas) mientras el consentimiento esté `pending`.
- **`is_correct` lo calcula el servidor** en `sync_offline_batch` a partir de la clave.
- **Versión global de contenido** (`content_version_seq`) en lugar de versión por fila: el cliente
  pide "todo lo posterior a mi cursor" por prueba.
- **FSRS en sync**: gana el estado con `updated_at` más reciente.
- **Competencias de Lectura Crítica**: se usan los nombres de la infografía oficial; los nombres del
  plan maestro quedan como `plan_alias` hasta cotejar con la Guía 2026.
- **`docs/DB_SCHEMA.sql` no se creó**: la fuente de verdad es `supabase/migrations/`; duplicarla
  invitaría a que se desincronice.
- **apps/** solo tienen README; se construyen en semanas 3-6.

### Pendiente de la semana 1
- [x] 2026-11-27 · Proyecto Supabase creado; migración 0001 y `seed.sql` aplicados.
- [x] 2026-11-27 · SMTP de Brevo conectado a Supabase Auth (probado con una invitación).
- [ ] Traducir al español las plantillas de correo de Auth y fijar el Site URL (textos en `docs/DESPLIEGUE_WEB.md`).
- [ ] Correr `supabase/seed_festivos_co.sql` en Supabase (lo hace el flujo "Cargar a Supabase"; festivos de Colombia 2026-2027, para que
      los plazos ARCO no cuenten festivos). Agregar 2028 antes de que termine 2027.
- [x] 2026-11-28 · Autorización parental y Política de Tratamiento (semanas 3-4).

