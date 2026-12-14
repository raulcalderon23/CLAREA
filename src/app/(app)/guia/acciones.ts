"use server";

import { RANGOS, textoRango, type Parametro } from "@/lib/calidad-agua";
import { usuarioActual } from "@/lib/datos";
import { conversar, type MensajeChat, type RespuestaIA } from "@/lib/ia";

const RANGOS_TEXTO = (Object.keys(RANGOS) as Parametro[])
  .map((p) => `- ${RANGOS[p].etiqueta}: ${textoRango(p)}`)
  .join("\n");

const INSTRUCCIONES = `Eres el asistente de la "Guía del agua" de Clarea, una app para técnicos de mantenimiento de piscinas en España.
Respondes a técnicos que están trabajando, a menudo con el móvil en la mano: en español, corto (máximo 6-8 líneas), práctico y sin rodeos. Usa listas cortas si ayudan.

Valores de referencia del Real Decreto 742/2013 (piscinas de uso colectivo):
${RANGOS_TEXTO}

Reglas:
- Habla de tratamiento del agua, equipos de piscina (filtros, bombas, cloradores salinos, dosificadores), limpieza y normativa sanitaria de piscinas. Si te preguntan otra cosa, di amablemente que solo ayudas con piscinas.
- Para dosis concretas, da la regla general y recuerda que manda la ficha del fabricante del producto; si falta el volumen de la piscina o la concentración del producto, pídelo.
- Seguridad: nunca mezclar productos químicos (sobre todo cloro con ácidos: desprende gas tóxico), añadir siempre el producto al agua y no al revés, guantes y gafas. En uso colectivo, si un valor está fuera de rango, no abrir al baño hasta corregirlo.
- Si no estás seguro de algo, dilo y sugiere consultar con la oficina o el fabricante.`;

/** Pregunta al chat de la Guía del agua (solo personas con sesión en la app). */
export async function preguntarGuia(mensajes: MensajeChat[]): Promise<RespuestaIA<string>> {
  await usuarioActual();
  const limpios = mensajes
    .filter((m) => (m.rol === "usuario" || m.rol === "ia") && typeof m.texto === "string" && m.texto.trim())
    .slice(-12)
    .map((m) => ({ rol: m.rol, texto: m.texto.slice(0, 2000) }));
  if (!limpios.length || limpios[limpios.length - 1].rol !== "usuario") {
    return { ok: false, error: "Escribe una pregunta." };
  }
  // La conversación debe empezar por el usuario.
  while (limpios[0]?.rol !== "usuario") limpios.shift();
  return conversar(INSTRUCCIONES, limpios, { esfuerzo: "low", maxTokens: 4000 });
}
