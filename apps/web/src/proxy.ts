import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "./lib/env";

/** Refresca la sesion de Supabase en cada visita a paginas privadas (cookies httpOnly). */
export async function proxy(request: NextRequest) {
  const env = publicEnv();
  let response = NextResponse.next({ request });
  if (!env) return response;

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  try {
    await supabase.auth.getUser();
  } catch {
    // Si Supabase no responde, la página sigue cargando y muestra su propio error.
  }
  return response;
}

export const config = {
  matcher: ["/inicio/:path*", "/estudiar/:path*", "/cuenta/:path*", "/api/consentimiento/enviar"],
};
