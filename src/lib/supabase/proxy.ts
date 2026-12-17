import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/config";

const RUTAS_PUBLICAS = ["/login", "/offline", "/auth", "/unirse", "/legal", "/alta"];

/** Refresca la sesión en cada petición y manda al login si no hay usuario. */
export async function actualizarSesion(request: NextRequest) {
  if (!supabaseConfigurado) return NextResponse.next({ request });

  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(lista, cabeceras) {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
        Object.entries(cabeceras ?? {}).forEach(([k, v]) => respuesta.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const usuario = data?.claims;
  const ruta = request.nextUrl.pathname;

  // "/" es la página de presentación cuando no hay sesión.
  if (!usuario && ruta !== "/" && !RUTAS_PUBLICAS.some((p) => ruta.startsWith(p))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return respuesta;
}
