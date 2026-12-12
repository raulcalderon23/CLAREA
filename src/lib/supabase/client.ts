import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

/** Cliente de Supabase para componentes que se ejecutan en el navegador. */
export function crearClienteNavegador() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
}
