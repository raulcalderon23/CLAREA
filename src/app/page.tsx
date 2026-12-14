import { redirect } from "next/navigation";
import { connection } from "next/server";
import { supabaseConfigurado } from "@/lib/config";
import { usuarioActual } from "@/lib/datos";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Presentacion } from "./_presentacion/presentacion";

/** Sin sesión: presentación de Clarea. Con sesión: cada uno a su app. */
export default async function Inicio() {
  await connection();
  if (!supabaseConfigurado) redirect("/programa/hoy");
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return <Presentacion />;
  const { perfil } = await usuarioActual();
  redirect(perfil.rol === "admin" ? "/jefe" : "/programa/hoy");
}
