/**
 * Lo específico del sector piscinas. Si algún día hay otro sector
 * (ascensores, jardinería…), tendrá su propio archivo con sus tareas.
 */
import type { Parametro } from "@/lib/calidad-agua";

export const TAREAS_PISCINA = [
  { id: "limpieza_fondo", texto: "Limpieza de fondo" },
  { id: "superficie", texto: "Recoger superficie" },
  { id: "cepillado", texto: "Cepillar paredes y línea de agua" },
  { id: "skimmers", texto: "Vaciar skimmers" },
  { id: "prefiltro", texto: "Limpiar cesto de la bomba" },
  { id: "contralavado", texto: "Contralavado del filtro" },
  { id: "nivel_agua", texto: "Revisar nivel de agua" },
  { id: "equipos", texto: "Revisar bomba, clorador y dosificadores" },
] as const;

export const PRODUCTOS_FRECUENTES = [
  "Cloro granulado",
  "Cloro en pastillas",
  "Cloro choque",
  "Minorador de pH",
  "Incrementador de pH",
  "Floculante",
  "Algicida",
  "Sal",
];

export const UNIDADES = ["kg", "g", "l", "ml", "pastillas"];

/** Mediciones que se piden siempre, y las que van en "más mediciones". */
export const MEDICIONES_PRINCIPALES: Parametro[] = ["cloro_libre", "ph"];
export const MEDICIONES_EXTRA: Parametro[] = [
  "cloro_combinado",
  "temperatura",
  "turbidez",
  "acido_isocianurico",
  "redox",
];
