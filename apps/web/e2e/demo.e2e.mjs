// Prueba de punta a punta del modo demo (no necesita Supabase).
// Uso: pnpm --filter @icfes/web build, luego pnpm --filter @icfes/web start -p 3100 y
// BASE_URL=http://localhost:3100 pnpm --filter @icfes/web e2e
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const SHOTS = process.env.SHOTS_DIR;
const fail = (m) => {
  console.error(`FALLO: ${m}`);
  process.exit(1);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

async function answerAll({ rate }) {
  let n = 0;
  for (;;) {
    if (await page.getByRole("heading", { name: /^Terminaste/ }).isVisible().catch(() => false)) break;
    const option = page.locator("article ul button").first();
    await option.waitFor({ timeout: 10_000 });
    await option.click();
    if (rate === "mock") {
      await page.getByRole("button", { name: /^(Siguiente|Omitir)$/ }).click();
    } else {
      // Antes de ver la solucion se declara la confianza
      await page.getByRole("button", { name: /^Seguro/ }).click();
      // Retroalimentacion de las cuatro opciones visible tras responder
      const feedback = await page.locator("article ul li p").count();
      if (feedback !== 4) fail(`se esperaban 4 retroalimentaciones y hay ${feedback}`);
      if (rate === "fsrs") await page.getByRole("button", { name: "Bien", exact: true }).click();
      else await page.getByRole("button", { name: "Siguiente" }).click();
    }
    n++;
    if (n > 80) fail("la sesion no termina");
    await page.waitForTimeout(50);
  }
  return n;
}

await page.goto(`${BASE}/demo`);
await page.getByRole("link", { name: /Sesión diaria/ }).click();
await page.getByRole("button", { name: "Empezar" }).click();
if (SHOTS) await page.screenshot({ path: `${SHOTS}/1-pregunta.png`, fullPage: true });
await page.getByRole("button", { name: "☆ Marcar" }).click();
await page.locator("article ul button").first().click();
await page.getByRole("button", { name: /^Seguro/ }).waitFor({ timeout: 5000 }).catch(() => fail("no pide la confianza"));
if ((await page.locator("article ul li p").count()) !== 0) fail("muestra la solucion antes de pedir la confianza");
await page.getByRole("button", { name: /^Seguro/ }).click();
if (SHOTS) await page.screenshot({ path: `${SHOTS}/2-feedback.png`, fullPage: true });
await page.getByRole("button", { name: "Bien", exact: true }).click();
const daily = 1 + (await answerAll({ rate: "fsrs" }));
if (SHOTS) await page.screenshot({ path: `${SHOTS}/3-resultado.png`, fullPage: true });
const summary = await page.getByText(/Acertaste \d+ de \d+/).textContent();
console.log(`OK sesion diaria: ${daily} preguntas; ${summary}`);
if (!(await page.getByText("Lectura Crítica").first().isVisible())) fail("el resumen no muestra puntajes por prueba");

// La segunda sesion del dia no repite tarjetas que no estan vencidas
await page.goto(`${BASE}/demo/estudiar?modo=diaria`);
const second = await page.getByText(/^\d+ preguntas$/).textContent();
console.log(`OK segunda sesion diaria planea: ${second}`);

// Bandeja de repaso: la marcada y los errores de la sesion
await page.goto(`${BASE}/demo/estudiar?modo=marcadas`);
const marked = await page.getByText(/^\d+ preguntas$/).textContent();
if (marked !== "1 preguntas") fail(`marcadas: se esperaba 1 y hay ${marked}`);
await page.goto(`${BASE}/demo/estudiar?modo=errores`);
const errorsPlanned = await page.getByText(/^\d+ preguntas$/).textContent();
console.log(`OK bandeja: ${marked} marcadas, ${errorsPlanned} con error reciente`);

// Tipos de error: los distractores muestran su trampa al revelar
await page.goto(`${BASE}/demo`);
await page.getByRole("heading", { name: "Dónde puedes subir más" }).waitFor({ timeout: 5000 }).catch(() => fail("falta la evolución por evidencia"));
const gains = await page.getByText(/puntos de Puntaje Global si la dominas/).count();
console.log(`OK evolucion por evidencia: ${gains} evidencias con ganancia`);

// Sesion de rescate antes del simulacro
await page.goto(`${BASE}/demo/estudiar?modo=rescate`);
const rescue = await page.getByText(/^\d+ preguntas$/).textContent();
if (rescue === "0 preguntas") fail("la sesion de rescate esta vacia");
await page.getByRole("button", { name: "Empezar" }).click();
await page.locator("article ul button").first().click();
await page.getByRole("button", { name: /^Seguro/ }).click();
const traps = await page.getByText(/^Trampa:/).count();
if (traps < 1) fail("no se muestran los tipos de error de los distractores");
console.log(`OK rescate: ${rescue}; ${traps} trampas visibles`);

// Diagnostico relampago: una pregunta por prueba
await page.goto(`${BASE}/demo/estudiar?modo=relampago`);
await page.getByRole("button", { name: "Empezar" }).click();
const quick = await answerAll({ rate: "auto" });
if (quick !== 5) fail(`el diagnostico relampago tuvo ${quick} preguntas`);
if (!(await page.getByText("Tu mapa de brechas inicial").isVisible())) fail("falta el mapa de brechas");
console.log("OK diagnostico relampago: 5 preguntas");

await page.goto(`${BASE}/demo/estudiar?modo=diagnostico`);
await page.getByRole("button", { name: "Empezar" }).click();
const diag = await answerAll({ rate: "auto" });
console.log(`OK diagnostico: ${diag} preguntas`);

await page.goto(`${BASE}/demo/estudiar?modo=simulacro&escala=cuarto`);
const timeText = await page.getByText(/^Tiempo:/).textContent();
await page.getByRole("button", { name: "Empezar" }).click();
await page.getByText(/⏱/).waitFor({ timeout: 5000 }).catch(() => fail("el simulacro no muestra cronometro"));
if (SHOTS) await page.screenshot({ path: `${SHOTS}/4-simulacro.png`, fullPage: true });
const mock = await answerAll({ rate: "mock" });
const review = await page.getByRole("heading", { name: "Revisa tus respuestas" }).isVisible();
if (!review) fail("el simulacro no muestra la revision al final");
console.log(`OK simulacro: ${mock} preguntas, ${timeText}`);

// Resistencia progresiva: nivel 2 en dos sesiones con pausa controlada
await page.goto(`${BASE}/demo/estudiar?modo=simulacro&escala=media`);
await page.getByRole("heading", { name: "Resistencia progresiva" }).waitFor({ timeout: 10_000 }).catch(() => fail("falta la escalera de resistencia"));
await page.getByText(/2 sesiones/).waitFor({ timeout: 5000 }).catch(() => fail("el nivel 2 no se divide en dos sesiones"));
await page.getByRole("button", { name: "Empezar" }).click();
await page.locator("article ul button").first().click();
await page.getByRole("button", { name: "Siguiente" }).click();
await page.getByRole("button", { name: "Terminar la sesión 1" }).click();
await page.getByRole("heading", { name: "Pausa controlada" }).waitFor({ timeout: 5000 }).catch(() => fail("no hay pausa entre sesiones"));
await page.getByRole("button", { name: /Empezar la sesión 2/ }).click();
await page.getByText(/sesión 2 de 2/).waitFor({ timeout: 5000 }).catch(() => fail("no arranca la sesión 2"));
await page.getByRole("button", { name: "Terminar simulacro" }).click();
await page.getByRole("heading", { name: "Revisa tus respuestas" }).waitFor({ timeout: 10_000 }).catch(() => fail("el simulacro en dos sesiones no cierra"));
console.log("OK simulacro en dos sesiones con pausa");

// Racha por constancia (la sesion diaria de arriba ya cuenta hoy)
await page.goto(`${BASE}/demo`);
await page.getByRole("heading", { name: "Racha de constancia" }).waitFor({ timeout: 5000 }).catch(() => fail("falta la racha de constancia"));
if (!(await page.getByText("Hoy ya cumpliste. ¡Bien!").waitFor({ timeout: 5000 }).then(() => true, () => false))) fail("la sesion diaria completa no cuenta para la racha");
console.log("OK racha de constancia");

const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("saber11:demo:progress:v1") ?? "{}"));
console.log(`OK progreso local: ${stored.attempts?.length} intentos, ${Object.keys(stored.cards ?? {}).length} tarjetas`);

if (errors.length) fail(`errores de JavaScript: ${errors.join(" | ")}`);
await browser.close();
console.log("E2E demo: OK");
