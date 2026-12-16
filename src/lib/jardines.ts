/**
 * Lo específico de jardinería (lo de piscinas está en lib/piscinas.ts).
 * Un jardín no lleva mediciones del agua.
 */

export const TAREAS_JARDIN = [
  { id: "siega", texto: "Segar el césped" },
  { id: "bordes", texto: "Perfilar bordes" },
  { id: "setos", texto: "Podar setos" },
  { id: "poda", texto: "Poda de arbustos y árboles" },
  { id: "desbroce", texto: "Desbrozar y quitar malas hierbas" },
  { id: "hojas", texto: "Recoger hojas y restos" },
  { id: "riego", texto: "Revisar riego y aspersores" },
  { id: "abonado", texto: "Abonado" },
  { id: "plagas", texto: "Revisar plagas y enfermedades" },
] as const;

export const PRODUCTOS_JARDIN = [
  "Abono granulado",
  "Abono líquido",
  "Herbicida",
  "Insecticida",
  "Fungicida",
  "Semillas de césped",
  "Sustrato",
  "Corteza / mantillo",
];

export const UNIDADES_JARDIN = ["kg", "g", "l", "ml", "sacos"];

export const RIEGOS = {
  automatico: "Automático",
  goteo: "Goteo",
  manual: "Manual",
  ninguno: "Sin riego",
} as const;

export type Riego = keyof typeof RIEGOS;
