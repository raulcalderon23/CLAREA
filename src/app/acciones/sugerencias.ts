"use server";

import { usuarioActual } from "@/lib/datos";

/** Guarda una sugerencia o fallo (se lee en Supabase → sugerencias). */
export async function enviarSugerencia(texto: string, pagina: string): Promise<{ ok: boolean; error?: string }> {
  const { supabase, perfil } = await usuarioActual();
  const limpio = texto.trim().slice(0, 4000);
  if (!limpio) return { ok: false, error: "Escribe algo primero." };
  const { error } = await supabase.from("sugerencias").insert({
    empresa_id: perfil.empresa_id,
    perfil_id: perfil.id,
    texto: limpio,
    pagina: pagina.slice(0, 300),
  });
  if (error) return { ok: false, error: "No se pudo enviar. Prueba otra vez." };
  return { ok: true };
}
