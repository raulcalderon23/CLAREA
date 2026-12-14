import { atenderMcp, claveDeCabecera } from "@/lib/mcp/http";

// Igual que /api/mcp/<clave>, pero con la clave en "Authorization: Bearer <clave>".
async function atender(peticion: Request) {
  return atenderMcp(peticion, claveDeCabecera(peticion));
}

export const GET = atender;
export const POST = atender;
export const DELETE = atender;
