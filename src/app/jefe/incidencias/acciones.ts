"use server";

import { revalidatePath } from "next/cache";
import { jefeActual } from "@/lib/datos";
import { MAX_DESCRIPCION } from "@/lib/incidencias";

type Resultado = { error?: string } | undefined;

/** Gestión da por resuelta una incidencia, con una nota opcional de qué se hizo. */
export async function resolverIncidencia(id: string, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await jefeActual();
  const resolucion = String(form.get("resolucion") ?? "").trim().slice(0, MAX_DESCRIPCION) || null;
  const { error } = await supabase
    .from("incidencias")
    .update({ estado: "resuelta", resolucion, resuelta_por: perfil.id, resuelta_en: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: "No se pudo guardar: " + error.message };
  revalidar();
  return { error: undefined };
}

/** Vuelve a abrir una incidencia que se cerró por error o que ha vuelto a pasar. */
export async function reabrirIncidencia(form: FormData) {
  const { supabase } = await jefeActual();
  await supabase
    .from("incidencias")
    .update({ estado: "abierta", resolucion: null, resuelta_por: null, resuelta_en: null })
    .eq("id", String(form.get("id")));
  revalidar();
}

function revalidar() {
  revalidatePath("/jefe", "layout");
  revalidatePath("/visitas", "layout");
  revalidatePath("/clientes", "layout");
}
