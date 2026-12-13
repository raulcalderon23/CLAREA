/**
 * Valores de referencia del agua del vaso según el Real Decreto 742/2013
 * (Anexo I), para piscinas de uso colectivo. Revisar con la normativa
 * autonómica que aplique en cada caso.
 */
export type Parametro =
  | "ph"
  | "cloro_libre"
  | "cloro_combinado"
  | "bromo_total"
  | "temperatura"
  | "turbidez"
  | "acido_isocianurico"
  | "redox";

export type Rango = {
  etiqueta: string;
  unidad: string;
  min?: number;
  max?: number;
};

export const RANGOS: Record<Parametro, Rango> = {
  ph: { etiqueta: "pH", unidad: "", min: 7.2, max: 8.0 },
  cloro_libre: { etiqueta: "Cloro libre", unidad: "mg/l", min: 0.5, max: 2.0 },
  cloro_combinado: { etiqueta: "Cloro combinado", unidad: "mg/l", max: 0.6 },
  bromo_total: { etiqueta: "Bromo total", unidad: "mg/l", min: 2, max: 5 },
  temperatura: { etiqueta: "Temperatura", unidad: "ºC", min: 24, max: 30 },
  turbidez: { etiqueta: "Turbidez", unidad: "UNF", max: 5 },
  acido_isocianurico: { etiqueta: "Ácido isocianúrico", unidad: "mg/l", max: 75 },
  redox: { etiqueta: "Redox", unidad: "mV", min: 250, max: 900 },
};

export type Estado = "ok" | "fuera" | "sin_dato";

/** Dice si un valor medido está dentro del rango legal. */
export function evaluar(parametro: Parametro, valor: number | null | undefined): Estado {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "sin_dato";
  const { min, max } = RANGOS[parametro];
  if (min !== undefined && valor < min) return "fuera";
  if (max !== undefined && valor > max) return "fuera";
  return "ok";
}

/** Texto corto del rango, p. ej. "7,2 – 8" o "≤ 0,6 mg/l". */
export function textoRango(parametro: Parametro): string {
  const { min, max, unidad } = RANGOS[parametro];
  const n = (x: number) => x.toLocaleString("es-ES");
  const u = unidad ? ` ${unidad}` : "";
  if (min !== undefined && max !== undefined) return `${n(min)} – ${n(max)}${u}`;
  if (max !== undefined) return `≤ ${n(max)}${u}`;
  if (min !== undefined) return `≥ ${n(min)}${u}`;
  return "";
}

/** Convierte lo que escribe el técnico ("7,4", " 1.5 ") en número, o null. */
export function aNumero(texto: string | null | undefined): number | null {
  if (texto === null || texto === undefined) return null;
  const limpio = String(texto).trim().replace(",", ".");
  if (limpio === "") return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}
