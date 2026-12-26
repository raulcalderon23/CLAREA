import "server-only";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { contextoDeClave } from "./contexto";
import { crearServidorMcp } from "./servidor";

const errorJson = (status: number, mensaje: string) =>
  Response.json({ jsonrpc: "2.0", error: { code: -32001, message: mensaje }, id: null }, { status });

/**
 * Atiende una petición MCP (Streamable HTTP, sin sesión: cada petición es
 * independiente, que es lo que mejor va en Vercel).
 */
export async function atenderMcp(peticion: Request, clave: string | null) {
  const ctx = await contextoDeClave(clave);
  if (ctx === "sin_configurar") {
    return errorJson(503, "El conector de Clarea no está activado (falta SUPABASE_SECRET_KEY en el servidor).");
  }
  if (ctx === "sin_acceso") {
    return errorJson(503, "El conector de Clarea no puede leer la base de datos (falta la migración 0017 o la clave secreta no es correcta).");
  }
  if (ctx === "clave_no_valida") {
    return new Response(JSON.stringify({ error: "Clave de Clarea no válida o borrada." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  const servidor = crearServidorMcp(ctx);
  const transporte = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await servidor.connect(transporte);
  try {
    return await transporte.handleRequest(peticion);
  } finally {
    // Sin sesión: se cierra al acabar cada petición.
    void transporte.close();
    void servidor.close();
  }
}

/** La clave también puede venir en la cabecera Authorization: Bearer <clave>. */
export function claveDeCabecera(peticion: Request) {
  const valor = peticion.headers.get("authorization") ?? "";
  return valor.toLowerCase().startsWith("bearer ") ? valor.slice(7).trim() : null;
}
