import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { COLUMNAS_TRABAJO, normalizarTrabajo, type PiscinaOpcion, type Trabajo } from "@/lib/trabajos";
import { tipoSitio } from "@/lib/servicios";

/**
 * Piscinas y jardines activos para el desplegable, ordenados por cliente.
 * Los jardines llevan sus m² y metros de seto para presupuestar por medida.
 */
export async function piscinasParaElegir(supabase: SupabaseClient): Promise<PiscinaOpcion[]> {
  const { data } = await supabase
    .from("piscinas")
    .select("*, clientes(nombre)") // con * no falla sin las columnas de jardín (0013)
    .eq("activa", true)
    .returns<
      {
        id: string;
        nombre: string;
        servicio?: string;
        superficie_m2?: number | null;
        setos_m?: number | null;
        clientes: { nombre: string } | null;
      }[]
    >();
  return (data ?? [])
    .map((p) => ({
      id: p.id,
      nombre: p.nombre,
      cliente: p.clientes?.nombre ?? "Cliente",
      tipo: tipoSitio(p.servicio),
      superficie_m2: p.superficie_m2 == null ? null : Number(p.superficie_m2),
      setos_m: p.setos_m == null ? null : Number(p.setos_m),
    }))
    .sort((a, b) => a.cliente.localeCompare(b.cliente, "es") || a.nombre.localeCompare(b.nombre, "es"));
}

/** Un trabajo con sus líneas (null si no existe o falta la migración 0012). */
export async function leerTrabajo(supabase: SupabaseClient, id: string): Promise<Trabajo | null> {
  const { data } = await supabase.from("trabajos").select(COLUMNAS_TRABAJO).eq("id", id).maybeSingle<Trabajo>();
  return data ? normalizarTrabajo(data) : null;
}

/** Título y descripción del trabajo de una visita, para el técnico (sin precios). */
export async function trabajoDeVisita(supabase: SupabaseClient, visitaId: string) {
  const { data, error } = await supabase
    .from("visitas")
    .select("trabajos!visitas_trabajo_id_fkey(id, titulo, descripcion)")
    .eq("id", visitaId)
    .maybeSingle<{ trabajos: { id: string; titulo: string; descripcion: string | null } | null }>();
  return error ? null : (data?.trabajos ?? null);
}
