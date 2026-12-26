"use server";

import { revalidatePath } from "next/cache";
import { jefeActual } from "@/lib/datos";
import { huella, nuevaClave } from "@/lib/mcp/claves";

export type ResultadoClave = { clave?: string; error?: string } | undefined;

/** Crea una clave de conexión. Se enseña UNA vez; solo se guarda su huella. */
export async function crearClave(_: ResultadoClave, form: FormData): Promise<ResultadoClave> {
  const { supabase, perfil } = await jefeActual();
  const nombre = String(form.get("nombre") ?? "").trim().slice(0, 60) || "Asistente";
  const clave = nuevaClave();
  const { error } = await supabase.from("claves_mcp").insert({
    empresa_id: perfil.empresa_id,
    perfil_id: perfil.id,
    nombre,
    huella: huella(clave),
    inicio: clave.slice(0, 11),
  });
  if (error) return { error: "No se pudo crear la clave. ¿Falta pegar la migración 0017? (" + error.message + ")" };
  revalidatePath("/jefe/conector");
  return { clave };
}

export async function borrarClave(form: FormData) {
  const { supabase } = await jefeActual();
  await supabase.from("claves_mcp").delete().eq("id", String(form.get("id")));
  revalidatePath("/jefe/conector");
}
