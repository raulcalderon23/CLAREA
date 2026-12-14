import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHECKLIST_ESTANDAR, checklistDePiscina, type TareaChecklist } from "@/lib/checklist";

/**
 * Checklist de una piscina. Si aún no se ha aplicado la migración 0011
 * (no existe la columna), usa la estándar: así nunca impide cerrar visitas.
 */
export async function leerChecklist(supabase: SupabaseClient, piscinaId: string): Promise<TareaChecklist[]> {
  const { data, error } = await supabase
    .from("piscinas")
    .select("checklist")
    .eq("id", piscinaId)
    .maybeSingle<{ checklist: unknown }>();
  if (error || !data) return CHECKLIST_ESTANDAR;
  return checklistDePiscina(data.checklist);
}
