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

/**
 * Frecuencia en invierno (octubre a marzo). Sin valor = la misma todo el año.
 * Útil en jardines (en invierno el césped casi no crece) y en piscinas que
 * se invernan. Verano = abril a septiembre (ver migración 0014).
 */
export const FRECUENCIAS_INVIERNO = {
  semanal: "Cada semana",
  quincenal: "Cada 2 semanas",
  mensual: "Cada mes",
  pausa: "Sin visitas",
} as const;

export type FrecuenciaInvierno = keyof typeof FRECUENCIAS_INVIERNO;

export function esFrecuenciaInvierno(f: unknown): f is FrecuenciaInvierno {
  return typeof f === "string" && f in FRECUENCIAS_INVIERNO;
}

/** "Cada semana" o "Cada semana · en invierno, cada mes". */
export function textoPlan(frecuencia: Frecuencia, invierno?: string | null) {
  if (!esFrecuenciaInvierno(invierno) || invierno === frecuencia) return FRECUENCIAS[frecuencia];
  return `${FRECUENCIAS[frecuencia]} (abr-sep) · ${FRECUENCIAS_INVIERNO[invierno].toLowerCase()} (oct-mar)`;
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
