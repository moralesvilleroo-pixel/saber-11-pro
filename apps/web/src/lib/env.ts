/** URL pública del proyecto de Supabase (no es secreta). Se usa si la variable falta o está mal escrita. */
export const DEFAULT_SUPABASE_URL = "https://novsanrtiujfcwpromvt.supabase.co";

function clean(v: string | undefined): string {
  return (v ?? "").trim().replace(/^["']|["']$/g, "").trim();
}

/** Deja solo el origen https://<ref>.supabase.co aunque traiga /rest/v1, barra final u otro camino. */
function supabaseOrigin(v: string): string | null {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && u.hostname.endsWith(".supabase.co") ? u.origin : null;
  } catch {
    return null;
  }
}

function jwtRole(token: string): string | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    const role: unknown = (JSON.parse(json) as { role?: unknown }).role;
    return typeof role === "string" ? role : null;
  } catch {
    return null;
  }
}

/**
 * Solo acepta llaves públicas: `sb_publishable_...` o un JWT con rol `anon`.
 * Una llave `service_role` o `sb_secret_` pegada por error nunca llega al navegador.
 */
export function isPublicAnonKey(v: string): boolean {
  if (v.startsWith("sb_publishable_")) return true;
  return v.startsWith("eyJ") && jwtRole(v) === "anon";
}

/** Elige URL y llave aunque vengan intercambiadas, con comillas o con espacios. */
export function resolvePublicEnv(
  rawUrl: string | undefined,
  rawKey: string | undefined,
): { url: string; anonKey: string } | null {
  const values = [clean(rawUrl), clean(rawKey)];
  const url = values.map(supabaseOrigin).find((v): v is string => v !== null) ?? DEFAULT_SUPABASE_URL;
  const anonKey = values.find(isPublicAnonKey);
  return anonKey ? { url, anonKey } : null;
}

/** Variables publicas. Next las incrusta en el cliente porque se leen con su nombre completo. */
export function publicEnv(): { url: string; anonKey: string } | null {
  return resolvePublicEnv(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function siteUrl(fallbackOrigin?: string): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? fallbackOrigin ?? "http://localhost:3000").replace(/\/+$/, "");
}
