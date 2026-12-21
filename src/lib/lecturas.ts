/**
 * Valores que el técnico elige con un toque (como en Skimmer: se pulsa el
 * valor en vez de escribirlo). Si el valor no está, puede escribir otro.
 */
import type { Parametro } from "@/lib/calidad-agua";

const serie = (desde: number, hasta: number, paso: number) => {
  const valores: number[] = [];
  for (let v = desde; v <= hasta + 1e-9; v += paso) valores.push(Math.round(v * 100) / 100);
  return valores;
};

export const VALORES_LECTURA: Record<Parametro, number[]> = {
  cloro_libre: [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10],
  ph: serie(6.8, 8.4, 0.2),
  cloro_combinado: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.5, 2],
  bromo_total: [0, 1, 2, 3, 4, 5, 6, 8, 10],
  temperatura: serie(14, 34, 2),
  turbidez: [0, 1, 2, 3, 4, 5, 8, 10],
  acido_isocianurico: [0, 10, 20, 30, 40, 50, 60, 75, 100, 150],
  redox: [200, 300, 400, 500, 600, 650, 700, 750, 800, 900],
};

/** Cantidades rápidas para la dosis de cada unidad. */
export const CANTIDADES_DOSIS: Record<string, number[]> = {
  kg: [0.25, 0.5, 1, 1.5, 2, 3, 5],
  g: [50, 100, 200, 250, 500],
  l: [0.25, 0.5, 1, 2, 3, 5, 10],
  ml: [50, 100, 250, 500],
  pastillas: [1, 2, 3, 4, 5, 6],
};

/** Unidad habitual de cada producto frecuente. */
export const UNIDAD_PRODUCTO: Record<string, string> = {
  "Cloro granulado": "kg",
  "Cloro en pastillas": "pastillas",
  "Cloro choque": "kg",
  "Minorador de pH": "l",
  "Incrementador de pH": "kg",
  Floculante: "l",
  Algicida: "l",
  Sal: "kg",
};

/** "1,5" a partir de 1.5 (como se escribe en España). */
export const numeroEs = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
