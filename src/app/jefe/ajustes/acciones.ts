"use server";

import { revalidatePath } from "next/cache";
import { jefeActual } from "@/lib/datos";
import { SERVICIOS_EMPRESA } from "@/lib/servicios";
import { aNumero } from "@/lib/calidad-agua";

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

/** Tarifas para presupuestar jardines por m² y nº ROPO de la empresa. */
export async function guardarJardineria(_: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await jefeActual();
  const cesped = aNumero(String(form.get("tarifa_cesped_m2") ?? ""));
  const seto = aNumero(String(form.get("tarifa_seto_m") ?? ""));
  if ((cesped ?? 0) < 0 || (seto ?? 0) < 0) return { error: "Los precios no pueden ser negativos." };
  const ropo = String(form.get("ropo") ?? "").trim().slice(0, 40) || null;
  const { error } = await supabase
    .from("empresas")
    .update({ tarifa_cesped_m2: cesped, tarifa_seto_m: seto, ropo })
    .eq("id", perfil.empresa_id);
  if (error) {
    return {
      error: /tarifa|ropo/.test(error.message)
        ? "Falta aplicar la migración 0014 en Supabase."
        : "No se pudo guardar: " + error.message,
    };
  }
  revalidatePath("/jefe", "layout");
  return { error: undefined };
}
