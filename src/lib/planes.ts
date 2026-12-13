import type { SupabaseClient } from "@supabase/supabase-js";
import { sumarDias } from "./fechas";

export const FRECUENCIAS = {
  semanal: "Cada semana",
  quincenal: "Cada 2 semanas",
  mensual: "Cada mes",
} as const;

export type Frecuencia = keyof typeof FRECUENCIAS;

export function esFrecuencia(f: unknown): f is Frecuencia {
  return typeof f === "string" && f in FRECUENCIAS;
}

/** Cuántos días por delante se crean las visitas de los planes. */
const DIAS_POR_DELANTE = 120;

/**
 * Crea las visitas que falten de mis planes (no duplica).
 * Si falla (p. ej. falta la migración 0005), el programa se ve igual.
 */
export async function generarVisitas(supabase: SupabaseClient, hoy: string) {
  const { error } = await supabase.rpc("generar_visitas", {
    hasta: sumarDias(hoy, DIAS_POR_DELANTE),
  });
  if (error) console.error("generar_visitas:", error.message);
}
