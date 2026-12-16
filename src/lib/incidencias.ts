/**
 * Incidencias: un problema que el técnico ve en una piscina y que tiene que
 * resolver la oficina ("la bomba hace ruido", "no había nadie para abrir").
 * El técnico las crea (también sin cobertura) y gestión las resuelve.
 */
export const TIPOS_INCIDENCIA = {
  averia: { texto: "Avería", icono: "🔧" },
  agua: { texto: "Agua", icono: "💧" },
  acceso: { texto: "Sin acceso", icono: "🚪" },
  cliente: { texto: "Cliente", icono: "🙋" },
  material: { texto: "Falta material", icono: "📦" },
  // Como en Jobber/Aspire: el técnico ve algo que se le puede vender al
  // cliente (podar un árbol, resembrar…) y la oficina le hace un presupuesto.
  mejora: { texto: "Trabajo extra", icono: "💡" },
  otro: { texto: "Otro", icono: "⚠️" },
} as const;

export type TipoIncidencia = keyof typeof TIPOS_INCIDENCIA;
export const esTipoIncidencia = (t: unknown): t is TipoIncidencia =>
  typeof t === "string" && t in TIPOS_INCIDENCIA;

export const MAX_DESCRIPCION = 2000;

/**
 * Lo que manda el técnico. Es un objeto simple para poder guardarlo en el
 * móvil sin cobertura. El id se genera en el móvil: si se envía dos veces,
 * no se duplica.
 */
export type NuevaIncidencia = {
  id: string;
  empresaId: string;
  piscinaId: string;
  visitaId: string | null;
  tipo: TipoIncidencia;
  descripcion: string;
  urgente: boolean;
  /** Ruta de la foto en el bucket "fotos", si la hay. */
  fotoRuta: string | null;
};

/** Dónde va la foto de una incidencia (la primera carpeta es la empresa, por RLS). */
export const rutaFotoIncidencia = (empresaId: string, id: string) => `${empresaId}/incidencias/${id}.jpg`;

/** Devuelve un mensaje si algo no cuadra, o null si se puede enviar. */
export function validarIncidencia(n: NuevaIncidencia): string | null {
  if (!esTipoIncidencia(n.tipo)) return "Elige qué tipo de problema es.";
  if (!n.descripcion.trim()) return "Cuenta en una frase qué pasa.";
  if (n.descripcion.length > MAX_DESCRIPCION) return "La descripción es demasiado larga.";
  if (n.fotoRuta && n.fotoRuta !== rutaFotoIncidencia(n.empresaId, n.id)) return "La foto no es válida.";
  return null;
}

/** Incidencia tal como se lee de la base de datos para mostrarla. */
export type Incidencia = {
  id: string;
  piscina_id: string;
  visita_id: string | null;
  tipo: TipoIncidencia;
  descripcion: string;
  urgente: boolean;
  foto_ruta: string | null;
  estado: "abierta" | "resuelta";
  resolucion: string | null;
  resuelta_en: string | null;
  creado_en: string;
  autor: { nombre: string } | null;
  resolutor: { nombre: string } | null;
  piscinas: { nombre: string; cliente_id: string; clientes: { nombre: string } | null } | null;
};

export const COLUMNAS_INCIDENCIA = `id, piscina_id, visita_id, tipo, descripcion, urgente, foto_ruta, estado,
  resolucion, resuelta_en, creado_en,
  autor:perfiles!incidencias_creada_por_fkey(nombre),
  resolutor:perfiles!incidencias_resuelta_por_fkey(nombre),
  piscinas(nombre, cliente_id, clientes(nombre))`;
