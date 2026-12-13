import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_INVITACION, esCodigo, normalizarCodigo } from "@/lib/equipo";

/**
 * Enlace de invitación que el jefe manda por WhatsApp: /unirse/CODIGO.
 * Guarda el código y lleva a crear la cuenta; al terminar, la bienvenida
 * ya lo tiene puesto.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/unirse/[codigo]">) {
  const { codigo } = await params;
  const limpio = normalizarCodigo(codigo);
  const url = request.nextUrl.clone();
  url.pathname = "/bienvenida";
  url.search = "";
  const respuesta = NextResponse.redirect(url);
  if (esCodigo(limpio)) {
    respuesta.cookies.set(COOKIE_INVITACION, limpio, {
      maxAge: 60 * 60 * 24 * 14,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: request.nextUrl.protocol === "https:",
    });
  }
  return respuesta;
}
