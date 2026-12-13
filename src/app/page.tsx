import { redirect } from "next/navigation";
import { connection } from "next/server";
import { supabaseConfigurado } from "@/lib/config";
import { usuarioActual } from "@/lib/datos";

/** Cada uno a su app: el jefe a la suya, el técnico a su programa. */
export default async function Inicio() {
  await connection();
  if (!supabaseConfigurado) redirect("/programa/hoy");
  const { perfil } = await usuarioActual();
  redirect(perfil.rol === "admin" ? "/jefe" : "/programa/hoy");
}
