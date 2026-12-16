import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checklistDeSitio, checklistEstandar, type TareaChecklist } from "@/lib/checklist";
import { tipoSitio, type TipoSitio } from "@/lib/servicios";
import { COLUMNAS_TRATAMIENTO, type Tratamiento } from "@/lib/fitosanitarios";

/**
 * Checklist y tipo (piscina o jardín) de un sitio. Si aún faltan las
 * migraciones 0011 o 0013 (no existe la columna), prueba con menos columnas:
 * así nunca impide cerrar visitas.
 */
export async function leerChecklist(
  supabase: SupabaseClient,
  piscinaId: string,
): Promise<TareaChecklist[]> {
  return (await leerSitio(supabase, piscinaId)).checklist;
}

export async function leerSitio(
  supabase: SupabaseClient,
  piscinaId: string,
): Promise<{ tipo: TipoSitio; checklist: TareaChecklist[]; superficie: number | null }> {
  const conTipo = await supabase
    .from("piscinas")
    .select("checklist, servicio, superficie_m2")
    .eq("id", piscinaId)
    .maybeSingle<{ checklist: unknown; servicio: string; superficie_m2: number | null }>();
  if (!conTipo.error && conTipo.data) {
    const tipo = tipoSitio(conTipo.data.servicio);
    const superficie = conTipo.data.superficie_m2 == null ? null : Number(conTipo.data.superficie_m2);
    return { tipo, checklist: checklistDeSitio(conTipo.data.checklist, tipo), superficie };
  }
  const sinTipo = await supabase
    .from("piscinas")
    .select("checklist")
    .eq("id", piscinaId)
    .maybeSingle<{ checklist: unknown }>();
  if (sinTipo.error || !sinTipo.data) return { tipo: "piscina", checklist: checklistEstandar(), superficie: null };
  return { tipo: "piscina", checklist: checklistDeSitio(sinTipo.data.checklist), superficie: null };
}

/** Tratamientos fitosanitarios de una visita ([] si no hay o falta la migración 0014). */
export async function tratamientosDeVisita(supabase: SupabaseClient, visitaId: string): Promise<Tratamiento[]> {
  const { data, error } = await supabase
    .from("tratamientos_fito")
    .select(COLUMNAS_TRATAMIENTO)
    .eq("visita_id", visitaId)
    .order("creado_en")
    .returns<Tratamiento[]>();
  return error ? [] : (data ?? []);
}

/** Nº de carné fitosanitario de una persona (null si no tiene o falta la migración 0014). */
export async function carneFito(supabase: SupabaseClient, perfilId: string): Promise<string | null> {
  const { data } = await supabase.from("perfiles").select("*").eq("id", perfilId).maybeSingle<{ carne_fito?: string | null }>();
  return data?.carne_fito ?? null;
}
