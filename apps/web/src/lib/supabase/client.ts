"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "../env";

let client: SupabaseClient | null = null;

export function browserSupabase(): SupabaseClient {
  const env = publicEnv();
  if (!env) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY");
  client ??= createBrowserClient(env.url, env.anonKey);
  return client;
}

/**
 * Mensaje para la persona cuando la llamada a Supabase ni siquiera se pudo hacer
 * (variables sin configurar, URL mal escrita o sin internet). Evita que un botón se quede en "Creando...".
 */
export function connectionErrorMessage(e: unknown): string {
  if (!publicEnv()) return "Las cuentas aún no están conectadas a la base de datos. Usa la demo mientras tanto.";
  const detail = e instanceof Error ? e.message : String(e);
  return `No pudimos conectar con el servidor de cuentas (${detail}). Revisa tu internet e intenta de nuevo.`;
}
