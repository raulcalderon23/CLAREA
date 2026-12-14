"use server";

import { revalidatePath } from "next/cache";
import { usuarioActual } from "@/lib/datos";
import { validarIncidencia, type NuevaIncidencia } from "@/lib/incidencias";

/**
 * El técnico avisa de un problema. Se llama al pulsar "Enviar aviso" y
 * también al mandar lo que se guardó en el móvil sin cobertura.
 */
export async function crearIncidencia(n: NuevaIncidencia): Promise<{ ok?: true; error?: string }> {
  const aviso = validarIncidencia(n);
  if (aviso) return { error: aviso };

  const { supabase, perfil } = await usuarioActual();
  if (n.empresaId !== perfil.empresa_id) return { error: "Esta piscina no es de tu empresa." };

  const { error } = await supabase.from("incidencias").insert({
    id: n.id,
    empresa_id: perfil.empresa_id,
    piscina_id: n.piscinaId,
    visita_id: n.visitaId,
    creada_por: perfil.id,
    tipo: n.tipo,
    descripcion: n.descripcion.trim(),
    urgente: n.urgente,
    foto_ruta: n.fotoRuta,
  });
  // 23505 = ya estaba (un envío anterior llegó): no es un error.
  if (error && error.code !== "23505") {
    return {
      error: /incidencias/.test(error.message)
        ? "La oficina aún no tiene activados los avisos (falta la migración 0011)."
        : "No se pudo enviar el aviso: " + error.message,
    };
  }

  if (n.visitaId) revalidatePath(`/visitas/${n.visitaId}`);
  revalidatePath("/jefe", "layout");
  return { ok: true };
}
