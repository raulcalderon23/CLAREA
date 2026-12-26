import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { huella, pareceClave } from "./claves";

/** Quién está usando el conector: siempre un jefe y siempre de UNA empresa. */
export type ContextoMcp = {
  db: SupabaseClient;
  empresaId: string;
  empresa: string;
  perfilId: string;
  nombre: string;
};

export type ErrorContexto = "sin_configurar" | "sin_acceso" | "clave_no_valida";

/**
 * Comprueba la clave y devuelve el contexto. La clave deja de valer si se
 * borra en la app o si la persona deja de ser jefe o sale del equipo.
 */
export async function contextoDeClave(clave: unknown): Promise<ContextoMcp | ErrorContexto> {
  const db = crearClienteAdmin();
  if (!db) return "sin_configurar";
  if (!pareceClave(clave)) return "clave_no_valida";

  const { data, error } = await db
    .from("claves_mcp")
    .select("id, empresa_id, perfil_id, perfiles(nombre, rol, empresa_id), empresas(nombre)")
    .eq("huella", huella(clave))
    .maybeSingle<{
      id: string;
      empresa_id: string;
      perfil_id: string;
      perfiles: { nombre: string; rol: string; empresa_id: string } | null;
      empresas: { nombre: string } | null;
    }>();
  if (error) {
    console.error("Conector de IA: no se pudo leer claves_mcp:", error.message);
    return "sin_acceso";
  }
  if (!data?.perfiles || data.perfiles.rol !== "admin" || data.perfiles.empresa_id !== data.empresa_id) {
    return "clave_no_valida";
  }
  await db.from("claves_mcp").update({ ultimo_uso: new Date().toISOString() }).eq("id", data.id);
  return {
    db,
    empresaId: data.empresa_id,
    empresa: data.empresas?.nombre ?? "",
    perfilId: data.perfil_id,
    nombre: data.perfiles.nombre,
  };
}
