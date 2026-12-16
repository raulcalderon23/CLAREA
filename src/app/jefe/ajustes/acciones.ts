"use server";

import { revalidatePath } from "next/cache";
import { jefeActual } from "@/lib/datos";
import { SERVICIOS_EMPRESA } from "@/lib/servicios";

type Resultado = { error?: string } | undefined;

/** Guarda qué servicios hace la empresa (piscinas, jardinería o los dos). */
export async function guardarServicios(_: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await jefeActual();
  const elegidos = SERVICIOS_EMPRESA.filter((s) => form.getAll("servicios").includes(s));
  if (elegidos.length === 0) return { error: "Elige al menos un servicio." };
  const { error } = await supabase.from("empresas").update({ servicios: elegidos }).eq("id", perfil.empresa_id);
  if (error) {
    return {
      error: /servicios/.test(error.message)
        ? "Falta aplicar la migración 0013 en Supabase."
        : "No se pudo guardar: " + error.message,
    };
  }
  revalidatePath("/", "layout");
  return { error: undefined };
}
