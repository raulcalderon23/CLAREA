"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { crearIncidencia } from "@/app/(app)/incidencias/acciones";
import { rutaFotoIncidencia, type NuevaIncidencia } from "@/lib/incidencias";

/**
 * Sube la foto (si hay) y crea la incidencia. Lo usan el formulario y la
 * sincronización de lo guardado sin cobertura. Los errores de red se lanzan
 * para que quien llama la guarde en el móvil.
 */
export async function enviarIncidencia(
  supabase: SupabaseClient,
  incidencia: NuevaIncidencia,
  foto: Blob | null,
): Promise<{ ok?: true; error?: string }> {
  let fotoRuta: string | null = null;
  if (foto) {
    fotoRuta = rutaFotoIncidencia(incidencia.empresaId, incidencia.id);
    const { error } = await supabase.storage.from("fotos").upload(fotoRuta, foto, { contentType: "image/jpeg" });
    // Si ya estaba subida (un intento anterior a medias), seguimos.
    if (error && !/exists|duplicate/i.test(error.message)) throw error;
  }
  return crearIncidencia({ ...incidencia, fotoRuta });
}
