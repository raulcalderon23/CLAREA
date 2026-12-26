import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/config";

/**
 * Cliente con la clave SECRETA de Supabase: se salta las reglas RLS.
 * Solo para el conector de IA, que no tiene sesión de usuario. Todo lo que
 * lo use DEBE filtrar por empresa (ver src/lib/mcp/servidor.ts).
 */
export function crearClienteAdmin() {
  const clave = process.env.SUPABASE_SECRET_KEY;
  if (!SUPABASE_URL || !clave) return null;
  return createClient(SUPABASE_URL, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
