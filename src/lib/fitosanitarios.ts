/**
 * Registro de tratamientos fitosanitarios (RD 1311/2012): quien aplica
 * productos fitosanitarios de forma profesional tiene que apuntar cada
 * tratamiento (fecha, producto y su nº de registro, plaga, dosis, superficie
 * y aplicador con su carné). Solo en jardines.
 */
import { aNumero } from "@/lib/calidad-agua";

/** Lo que escribe el técnico, tal cual (se guarda así en el móvil sin cobertura). */
export type TratamientoCierre = {
  producto: string;
  num_registro: string;
  plaga: string;
  dosis: string;
  cantidad: string;
  unidad: string;
  superficie_m2: string;
  plazo_reentrada_h: string;
};

/** Un tratamiento guardado. */
export type Tratamiento = {
  id: string;
  piscina_id: string;
  visita_id: string | null;
  aplicado_en: string;
  aplicador_nombre: string | null;
  carne_numero: string | null;
  producto: string;
  num_registro: string | null;
  plaga: string | null;
  dosis: string | null;
  cantidad: number | null;
  unidad: string | null;
  superficie_m2: number | null;
  plazo_reentrada_h: number | null;
};

export const UNIDADES_FITO = ["l", "ml", "kg", "g"];

const CAMPOS = ["producto", "num_registro", "plaga", "dosis", "cantidad", "unidad", "superficie_m2", "plazo_reentrada_h"] as const;

/** Lee las filas del formulario de la visita (campos fito_* repetidos). Ignora las vacías. */
export function tratamientosDeFormulario(form: FormData): TratamientoCierre[] {
  const columnas = Object.fromEntries(CAMPOS.map((c) => [c, form.getAll(`fito_${c}`).map((v) => String(v).trim())]));
  return columnas.producto
    .map((_, i) => Object.fromEntries(CAMPOS.map((c) => [c, columnas[c][i] ?? ""])) as TratamientoCierre)
    .filter((t) => CAMPOS.some((c) => c !== "unidad" && t[c] !== ""));
}

/** Mensaje si algún tratamiento no cuadra, o null. */
export function validarTratamientos(lista: TratamientoCierre[] = []): string | null {
  for (const t of lista) {
    if (!t.producto) return "En el tratamiento fitosanitario falta el nombre del producto.";
    if (t.cantidad && aNumero(t.cantidad) === null) return `La cantidad de "${t.producto}" no es un número.`;
    if (t.superficie_m2 && aNumero(t.superficie_m2) === null) return `La superficie de "${t.producto}" no es un número.`;
    const plazo = t.plazo_reentrada_h ? aNumero(t.plazo_reentrada_h) : 0;
    if (plazo === null || plazo < 0 || plazo > 720 || !Number.isInteger(plazo)) {
      return `El plazo de reentrada de "${t.producto}" tiene que ser un número de horas (0 a 720).`;
    }
  }
  return null;
}

/** Pasa lo escrito a la fila de la tabla. */
export function filaTratamiento(t: TratamientoCierre) {
  const corto = (v: string, max: number) => v.slice(0, max) || null;
  return {
    producto: t.producto.slice(0, 200),
    num_registro: corto(t.num_registro, 40),
    plaga: corto(t.plaga, 200),
    dosis: corto(t.dosis, 60),
    cantidad: aNumero(t.cantidad),
    unidad: corto(t.unidad, 20),
    superficie_m2: aNumero(t.superficie_m2),
    plazo_reentrada_h: t.plazo_reentrada_h ? aNumero(t.plazo_reentrada_h) : null,
  };
}

/** Columnas para leer el registro. */
export const COLUMNAS_TRATAMIENTO = `id, piscina_id, visita_id, aplicado_en, aplicador_nombre, carne_numero, producto,
  num_registro, plaga, dosis, cantidad, unidad, superficie_m2, plazo_reentrada_h`;

/** "2,5 l" o "" */
export const cantidadTexto = (t: Pick<Tratamiento, "cantidad" | "unidad">) =>
  t.cantidad == null ? "" : `${Number(t.cantidad).toLocaleString("es-ES")} ${t.unidad ?? ""}`.trim();
