import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checklistDeSitio, checklistEstandar, type TareaChecklist } from "@/lib/checklist";
import { tipoSitio, type TipoSitio } from "@/lib/servicios";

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
): Promise<{ tipo: TipoSitio; checklist: TareaChecklist[] }> {
  const conTipo = await supabase
    .from("piscinas")
    .select("checklist, servicio")
    .eq("id", piscinaId)
    .maybeSingle<{ checklist: unknown; servicio: string }>();
  if (!conTipo.error && conTipo.data) {
    const tipo = tipoSitio(conTipo.data.servicio);
    return { tipo, checklist: checklistDeSitio(conTipo.data.checklist, tipo) };
  }
  const sinTipo = await supabase
    .from("piscinas")
    .select("checklist")
    .eq("id", piscinaId)
    .maybeSingle<{ checklist: unknown }>();
  if (sinTipo.error || !sinTipo.data) return { tipo: "piscina", checklist: checklistEstandar() };
  return { tipo: "piscina", checklist: checklistDeSitio(sinTipo.data.checklist) };
}
