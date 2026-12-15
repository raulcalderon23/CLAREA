/**
 * Material: cuánto producto se ha echado en un periodo, para saber qué
 * reponer y qué cobrar. Sale de los productos que apunta el técnico en
 * cada visita.
 */
export type ProductoGastado = { producto: string; cantidad: number | null; unidad: string | null };
export type FilaConsumo = { producto: string; unidad: string; total: number; visitas: number };

/** "Cloro  granulado" y "cloro granulado" cuentan como el mismo producto. */
const clave = (producto: string, unidad: string) => `${producto.trim().replace(/\s+/g, " ").toLowerCase()}|${unidad}`;

/** Suma por producto y unidad (no mezcla kg con litros), de más a menos. */
export function sumarConsumo(productos: ProductoGastado[]): FilaConsumo[] {
  const filas = new Map<string, FilaConsumo>();
  for (const p of productos) {
    const unidad = p.unidad?.trim() || "—";
    const k = clave(p.producto, unidad);
    const fila = filas.get(k) ?? { producto: p.producto.trim(), unidad, total: 0, visitas: 0 };
    fila.total += p.cantidad ?? 0;
    fila.visitas += 1;
    filas.set(k, fila);
  }
  return [...filas.values()].sort((a, b) => b.visitas - a.visitas || a.producto.localeCompare(b.producto, "es"));
}

export const PERIODOS = {
  semana: { texto: "7 días", dias: 7 },
  mes: { texto: "30 días", dias: 30 },
  trimestre: { texto: "90 días", dias: 90 },
} as const;
export type Periodo = keyof typeof PERIODOS;
export const esPeriodo = (p: unknown): p is Periodo => typeof p === "string" && p in PERIODOS;
