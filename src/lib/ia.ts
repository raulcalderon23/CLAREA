import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/**
 * IA de Clarea (Claude, de Anthropic). Necesita la variable ANTHROPIC_API_KEY
 * en Vercel; sin ella, los botones de IA avisan y el resto de la app va igual.
 */
export const iaConfigurada = Boolean(process.env.ANTHROPIC_API_KEY);

const MODELO = "claude-opus-5-5";

let cliente: Anthropic | null = null;
const anthropic = () => (cliente ??= new Anthropic());

type Contenido = Anthropic.Beta.BetaContentBlockParam[] | string;

export type RespuestaIA<T> = { ok: true; datos: T } | { ok: false; error: string };

/**
 * Pide a Claude una respuesta con la forma exacta del esquema (salida
 * estructurada). Si el modelo principal declina, la API reintenta con otro
 * modelo (fallbacks "default").
 */
export async function pedirDatos<S extends z.ZodType>(
  esquema: S,
  instrucciones: string,
  contenido: Contenido,
  { esfuerzo = "medium" as "low" | "medium" | "high" } = {},
): Promise<RespuestaIA<z.infer<S>>> {
  if (!iaConfigurada) {
    return { ok: false, error: "La IA no está activada: falta poner ANTHROPIC_API_KEY en Vercel." };
  }
  try {
    const respuesta = await anthropic().beta.messages.parse({
      model: MODELO,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: instrucciones,
      output_config: { effort: esfuerzo, format: betaZodOutputFormat(esquema) },
      messages: [{ role: "user", content: contenido }],
    });
    if (respuesta.stop_reason === "refusal") return { ok: false, error: "La IA no ha querido responder a esto." };
    if (respuesta.stop_reason === "max_tokens") return { ok: false, error: "Hay demasiado texto de golpe. Prueba con menos." };
    if (!respuesta.parsed_output) return { ok: false, error: "La IA no ha devuelto una respuesta válida. Prueba otra vez." };
    return { ok: true, datos: respuesta.parsed_output as z.infer<S> };
  } catch (e) {
    return errorIA(e);
  }
}

/** Traduce los errores de la API a un mensaje para el usuario. */
function errorIA(e: unknown): { ok: false; error: string } {
  if (e instanceof Anthropic.AuthenticationError) {
    return { ok: false, error: "La clave de la IA (ANTHROPIC_API_KEY) no es válida." };
  }
  if (e instanceof Anthropic.RateLimitError) {
    return { ok: false, error: "La IA está saturada ahora mismo. Prueba en un minuto." };
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return { ok: false, error: "No se pudo conectar con la IA. Revisa la cobertura." };
  }
  if (e instanceof Anthropic.APIError) {
    console.error("IA:", e.status, e.message);
    return { ok: false, error: "La IA ha fallado. Prueba otra vez." };
  }
  throw e;
}

export type MensajeChat = { rol: "usuario" | "ia"; texto: string };

/** Conversación de texto (p. ej. el chat de la Guía del agua). */
export async function conversar(
  instrucciones: string,
  mensajes: MensajeChat[],
  { esfuerzo = "low" as "low" | "medium" | "high", maxTokens = 4000 } = {},
): Promise<RespuestaIA<string>> {
  if (!iaConfigurada) {
    return { ok: false, error: "La IA no está activada: falta poner ANTHROPIC_API_KEY en Vercel." };
  }
  try {
    const respuesta = await anthropic().beta.messages.create({
      model: MODELO,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: instrucciones,
      output_config: { effort: esfuerzo },
      messages: mensajes.map((m) => ({ role: m.rol === "usuario" ? "user" : "assistant", content: m.texto })),
    });
    if (respuesta.stop_reason === "refusal") return { ok: false, error: "La IA no ha querido responder a esto." };
    const texto = respuesta.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    if (!texto) return { ok: false, error: "La IA no ha respondido. Prueba otra vez." };
    return { ok: true, datos: texto };
  } catch (e) {
    return errorIA(e);
  }
}
