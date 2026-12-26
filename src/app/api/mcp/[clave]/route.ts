import { atenderMcp } from "@/lib/mcp/http";

// Conector para asistentes de IA. La clave va en la dirección:
// https://<tu-web>/api/mcp/clarea_xxxx (así vale para Claude, ChatGPT, etc.).
async function atender(peticion: Request, ctx: RouteContext<"/api/mcp/[clave]">) {
  const { clave } = await ctx.params;
  return atenderMcp(peticion, clave);
}

export const GET = atender;
export const POST = atender;
export const DELETE = atender;
