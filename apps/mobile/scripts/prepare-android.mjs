// Prepara el proyecto Android: compila el cliente sin conexión, crea la carpeta android/ si falta,
// copia la web y pone los íconos generados desde apps/web/public/icon.svg.
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = (cmd) => execSync(cmd, { stdio: "inherit" });

run("pnpm --filter @icfes/offline build");
if (!existsSync("android")) run("pnpm exec cap add android");
run("pnpm exec cap sync android");

const out = mkdtempSync(join(tmpdir(), "s11-iconos-"));
run(`pnpm exec tauri icon ../web/public/icon.svg --output ${out}`);
const res = join("android", "app", "src", "main", "res");
for (const dir of readdirSync(join(out, "android"))) {
  cpSync(join(out, "android", dir), join(res, dir), { recursive: true });
}
rmSync(out, { recursive: true, force: true });
// Versión y firma. La firma de publicación sale de variables de entorno (secretos de GitHub);
// sin ellas solo se puede generar el APK de prueba (firmado con la llave de depuración).
const gradlePath = join("android", "app", "build.gradle");
let gradle = readFileSync(gradlePath, "utf8");
const versionCode = Number.parseInt(process.env.S11_VERSION_CODE ?? "1", 10) || 1;
const versionName = process.env.S11_VERSION_NAME ?? "0.1.0";
gradle = gradle.replace(/versionCode \d+/, `versionCode ${versionCode}`).replace(/versionName "[^"]*"/, `versionName "${versionName}"`);
if (!gradle.includes("s11Release")) {
  gradle = gradle.replace(
    "    buildTypes {",
    `    signingConfigs {
        s11Release {
            def ks = System.getenv("S11_KEYSTORE_FILE")
            if (ks) {
                storeFile file(ks)
                storePassword System.getenv("S11_KEYSTORE_PASSWORD")
                keyAlias System.getenv("S11_KEY_ALIAS")
                keyPassword System.getenv("S11_KEY_PASSWORD")
            }
        }
    }
    buildTypes {`,
  );
  gradle = gradle.replace(
    "            minifyEnabled false",
    `            minifyEnabled false
            if (System.getenv("S11_KEYSTORE_FILE")) signingConfig signingConfigs.s11Release`,
  );
}
writeFileSync(gradlePath, gradle);
console.log(`Proyecto Android listo en apps/mobile/android (versión ${versionName}, código ${versionCode})`);
