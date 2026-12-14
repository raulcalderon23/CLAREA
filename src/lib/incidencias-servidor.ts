import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { COLUMNAS_INCIDENCIA, type Incidencia } from "@/lib/incidencias";

export type IncidenciaVista = Incidencia & { fotoUrl: string | null };

/**
 * Lee incidencias con enlace temporal (1 hora) a su foto.
 * Si aún no se ha aplicado la migración 0011, devuelve una lista vacía y
 * faltaMigracion = true, para no romper las pantallas que las enseñan.
 */
export async function leerIncidencias(
  supabase: SupabaseClient,
  filtro: { estado?: "abierta" | "resuelta"; piscinaId?: string; limite?: number } = {},
): Promise<{ incidencias: IncidenciaVista[]; faltaMigracion: boolean }> {
  let consulta = supabase
    .from("incidencias")
    .select(COLUMNAS_INCIDENCIA)
    .order("urgente", { ascending: false })
    .order("creado_en", { ascending: false })
    .limit(filtro.limite ?? 100);
  if (filtro.estado) consulta = consulta.eq("estado", filtro.estado);
  if (filtro.piscinaId) consulta = consulta.eq("piscina_id", filtro.piscinaId);

  const { data, error } = await consulta.returns<Incidencia[]>();
  if (error) return { incidencias: [], faltaMigracion: true };

  const rutas = data.flatMap((i) => (i.foto_ruta ? [i.foto_ruta] : []));
  const { data: firmadas } = rutas.length
    ? await supabase.storage.from("fotos").createSignedUrls(rutas, 3600)
    : { data: [] };
  const url = new Map((firmadas ?? []).map((f) => [f.path, f.signedUrl]));
  return {
    incidencias: data.map((i) => ({ ...i, fotoUrl: (i.foto_ruta && url.get(i.foto_ruta)) || null })),
    faltaMigracion: false,
  };
}

/** Cuántas incidencias abiertas hay (0 si falta la migración). */
export async function contarAbiertas(supabase: SupabaseClient) {
  const { count } = await supabase
    .from("incidencias")
    .select("id", { count: "exact", head: true })
    .eq("estado", "abierta");
  return count ?? 0;
}
