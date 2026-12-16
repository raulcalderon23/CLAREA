/**
 * Servicios de Clarea: piscinas y jardinería.
 *
 * Se venden como dos productos, sobre la misma app. Cada empresa activa los
 * que hace (empresas.servicios) y no ve nada del otro.
 *
 * Cada "sitio" de un cliente (tabla piscinas) es una piscina o un jardín
 * (piscinas.servicio). Lo que cambia según el tipo está aquí.
 */
import { PRODUCTOS_FRECUENTES, TAREAS_PISCINA, UNIDADES } from "@/lib/piscinas";
import { PRODUCTOS_JARDIN, TAREAS_JARDIN, UNIDADES_JARDIN } from "@/lib/jardines";

/** Lo que ofrece una empresa. */
export type ServicioEmpresa = "piscinas" | "jardineria";
/** Lo que es cada sitio de un cliente. */
export type TipoSitio = "piscina" | "jardin";

export const SERVICIOS_EMPRESA: ServicioEmpresa[] = ["piscinas", "jardineria"];

export const TIPO_DE_SERVICIO: Record<ServicioEmpresa, TipoSitio> = { piscinas: "piscina", jardineria: "jardin" };

/** Lee lo guardado en empresas.servicios (sin la migración 0013 → solo piscinas). */
export function leerServicios(valor: unknown): ServicioEmpresa[] {
  const lista = Array.isArray(valor) ? SERVICIOS_EMPRESA.filter((s) => valor.includes(s)) : [];
  return lista.length ? lista : ["piscinas"];
}

/** Tipos de sitio que puede dar de alta una empresa con esos servicios. */
export const tiposDeEmpresa = (servicios: ServicioEmpresa[]) => servicios.map((s) => TIPO_DE_SERVICIO[s]);

export const tipoSitio = (valor: unknown): TipoSitio => (valor === "jardin" ? "jardin" : "piscina");

export const SITIOS = {
  piscina: {
    nombre: "Piscina",
    plural: "Piscinas",
    icono: "💧",
    tareas: TAREAS_PISCINA,
    productos: PRODUCTOS_FRECUENTES,
    unidades: UNIDADES,
    /** El jardín no lleva lecturas del agua. */
    conMediciones: true,
    ejemploNota: "Todo bien / agua algo verde, he echado choque / no había nadie para abrir…",
  },
  jardin: {
    nombre: "Jardín",
    plural: "Jardines",
    icono: "🌿",
    tareas: TAREAS_JARDIN,
    productos: PRODUCTOS_JARDIN,
    unidades: UNIDADES_JARDIN,
    conMediciones: false,
    ejemploNota: "Todo bien / el césped tiene calvas, conviene resembrar / un aspersor roto…",
  },
} as const;

export const NOMBRE_SERVICIO: Record<ServicioEmpresa, string> = { piscinas: "Piscinas", jardineria: "Jardinería" };
