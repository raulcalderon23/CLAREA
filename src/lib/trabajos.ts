/**
 * Trabajos puntuales y sus presupuestos: todo lo que no es el mantenimiento
 * fijo (reparaciones, cambio de arena, puesta en marcha…).
 * Recorrido: borrador → enviado → aceptado (o rechazado) → hecho.
 */
import { aNumero } from "@/lib/calidad-agua";

export const ESTADOS_TRABAJO = {
  borrador: { texto: "Borrador", clase: "bg-slate-100 text-slate-700" },
  enviado: { texto: "Enviado", clase: "bg-sky-100 text-sky-800" },
  aceptado: { texto: "Aceptado", clase: "bg-emerald-100 text-emerald-800" },
  rechazado: { texto: "Rechazado", clase: "bg-red-100 text-red-700" },
  hecho: { texto: "Hecho", clase: "bg-slate-800 text-white" },
} as const;

export type EstadoTrabajo = keyof typeof ESTADOS_TRABAJO;
export const esEstadoTrabajo = (e: unknown): e is EstadoTrabajo => typeof e === "string" && e in ESTADOS_TRABAJO;

/** Pestañas de la lista, en el orden del recorrido. */
export const PESTANAS_TRABAJOS = [
  { id: "presupuestos", texto: "Presupuestos", estados: ["borrador", "enviado"] },
  { id: "aceptados", texto: "Por hacer", estados: ["aceptado"] },
  { id: "hechos", texto: "Hechos", estados: ["hecho"] },
  { id: "rechazados", texto: "Rechazados", estados: ["rechazado"] },
] as const satisfies readonly { id: string; texto: string; estados: readonly EstadoTrabajo[] }[];

/** A qué estados se puede pasar desde cada uno (lo que ofrecen los botones). */
export const SIGUIENTES: Record<EstadoTrabajo, EstadoTrabajo[]> = {
  borrador: ["enviado", "aceptado", "rechazado"],
  enviado: ["aceptado", "rechazado", "borrador"],
  aceptado: ["hecho", "enviado"],
  rechazado: ["borrador"],
  hecho: ["aceptado"],
};

export const IVA_POR_DEFECTO = 21;
export const MAX_LINEAS = 50;

/**
 * Una línea del presupuesto. Las opcionales (extras que el cliente puede
 * añadir, como en Jobber) salen en el presupuesto pero no suman al total.
 */
export type Linea = { concepto: string; cantidad: number; precio: number; opcional?: boolean };

/** Piscina o jardín en el desplegable de un trabajo. */
export type PiscinaOpcion = {
  id: string;
  nombre: string;
  cliente: string;
  tipo: "piscina" | "jardin";
  superficie_m2: number | null;
  setos_m: number | null;
};

/** Tarifas de la empresa para presupuestar jardines por medida (€ sin IVA). */
export type TarifasJardin = { cesped_m2: number | null; seto_m: number | null };

/**
 * Líneas por medida de un jardín: m² de césped × €/m² y metros de seto × €/m.
 * Solo las que tienen medida en la ficha; el precio queda vacío si no hay tarifa.
 */
export function lineasPorMedida(sitio: PiscinaOpcion, tarifas: TarifasJardin) {
  const lineas: { etiqueta: string; unidad: string; concepto: string; cantidad: number; precio: number | null }[] = [];
  if (sitio.tipo !== "jardin") return lineas;
  if (sitio.superficie_m2) {
    lineas.push({
      etiqueta: "Césped",
      unidad: "m²",
      concepto: `Siega y mantenimiento de césped (${sitio.superficie_m2.toLocaleString("es-ES")} m², precio por m²)`,
      cantidad: sitio.superficie_m2,
      precio: tarifas.cesped_m2,
    });
  }
  if (sitio.setos_m) {
    lineas.push({
      etiqueta: "Setos",
      unidad: "m",
      concepto: `Recorte de setos (${sitio.setos_m.toLocaleString("es-ES")} m, precio por metro)`,
      cantidad: sitio.setos_m,
      precio: tarifas.seto_m,
    });
  }
  return lineas;
}

/** Base, IVA y total, redondeados a céntimos. */
export function totales(lineas: Linea[], iva: number) {
  const centimos = (n: number) => Math.round(n * 100) / 100;
  const base = centimos(lineas.filter((l) => !l.opcional).reduce((s, l) => s + l.cantidad * l.precio, 0));
  const cuota = centimos((base * iva) / 100);
  const extras = centimos(lineas.filter((l) => l.opcional).reduce((s, l) => s + l.cantidad * l.precio, 0));
  return { base, cuota, total: centimos(base + cuota), extras };
}

export const euros = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });

/** Lee las líneas del formulario (concepto/cantidad/precio repetidos). Ignora las vacías. */
export function lineasDeFormulario(form: FormData): { ok: true; lineas: Linea[] } | { ok: false; error: string } {
  const conceptos = form.getAll("concepto").map((c) => String(c).trim());
  const cantidades = form.getAll("cantidad").map(String);
  const precios = form.getAll("precio").map(String);
  const opcionales = form.getAll("opcional").map(String);
  const lineas: Linea[] = [];
  for (const [i, concepto] of conceptos.entries()) {
    if (!concepto) continue;
    const cantidad = aNumero(cantidades[i]) ?? 1;
    const precio = aNumero(precios[i]) ?? 0;
    if (cantidad <= 0) return { ok: false, error: `La cantidad de "${concepto}" tiene que ser mayor que 0.` };
    if (precio < 0) return { ok: false, error: `El precio de "${concepto}" no puede ser negativo.` };
    lineas.push({ concepto: concepto.slice(0, 300), cantidad, precio, opcional: opcionales[i] === "1" });
  }
  if (lineas.length > MAX_LINEAS) return { ok: false, error: `Como mucho ${MAX_LINEAS} líneas.` };
  return { ok: true, lineas };
}

/** Trabajo tal como se lee para la lista y la ficha. */
export type Trabajo = {
  id: string;
  numero: number;
  titulo: string;
  descripcion: string | null;
  estado: EstadoTrabajo;
  iva: number;
  validez_dias: number;
  piscina_id: string;
  incidencia_id: string | null;
  enviado_en: string | null;
  creado_en: string;
  piscinas: {
    nombre: string;
    cliente_id: string;
    clientes: { nombre: string; email: string | null; telefono: string | null; direccion: string | null; municipio: string | null } | null;
  } | null;
  trabajo_lineas: (Linea & { id: string; orden: number })[];
};

export const COLUMNAS_TRABAJO = `id, numero, titulo, descripcion, estado, iva, validez_dias, piscina_id, incidencia_id,
  enviado_en, creado_en,
  piscinas!trabajos_piscina_id_fkey(nombre, cliente_id, clientes(nombre, email, telefono, direccion, municipio)),
  trabajo_lineas(*)`; // con * sigue funcionando sin la columna opcional (0015)

/** Número visible del presupuesto, p. ej. "P-0007". */
export const codigoTrabajo = (numero: number) => `P-${String(numero).padStart(4, "0")}`;

/** Las líneas vienen de la base de datos como texto (numeric): a número y en orden. */
export function normalizarTrabajo<T extends Pick<Trabajo, "iva" | "trabajo_lineas">>(t: T): T {
  return {
    ...t,
    iva: Number(t.iva),
    trabajo_lineas: [...(t.trabajo_lineas ?? [])]
      .sort((a, b) => a.orden - b.orden)
      .map((l) => ({ ...l, cantidad: Number(l.cantidad), precio: Number(l.precio), opcional: Boolean(l.opcional) })),
  };
}
