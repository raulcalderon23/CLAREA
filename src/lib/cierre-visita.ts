/**
 * Datos con los que el técnico cierra una visita. Es un objeto simple para
 * poder guardarlo en el móvil sin cobertura y enviarlo más tarde.
 */
import { aNumero, type Parametro } from "@/lib/calidad-agua";
import { obligatoriasPendientes, type TareaChecklist } from "@/lib/checklist";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES } from "@/lib/piscinas";
import { tratamientosDeFormulario, validarTratamientos, type TratamientoCierre } from "@/lib/fitosanitarios";

export type CierreVisita = {
  id: string;
  estado: "hecha" | "no_realizada";
  notas: string | null;
  tareas: string[];
  /** Lo que escribió el técnico, tal cual ("7,4"). */
  mediciones: Partial<Record<Parametro, string>>;
  transparencia_ok: boolean;
  productos: { producto: string; cantidad: string; unidad: string }[];
  /**
   * Tratamientos fitosanitarios (solo jardines). Opcional: lo que se guardó
   * en el móvil antes de existir este campo no lo trae.
   */
  tratamientos?: TratamientoCierre[];
  /** Mandar el informe por email al cliente al guardar. */
  enviar_informe: boolean;
  /** Hora real del cierre (ISO), aunque se envíe horas después. */
  fin: string;
  /** Hora a la que se pulsó "Empezar" (ISO). Opcional: no siempre se pulsa. */
  inicio?: string | null;
};

export const PARAMETROS_VISITA: Parametro[] = [...MEDICIONES_PRINCIPALES, ...MEDICIONES_EXTRA];

export function cierreDesdeFormulario(form: FormData, estado: string): CierreVisita {
  const mediciones: CierreVisita["mediciones"] = {};
  for (const p of PARAMETROS_VISITA) {
    const v = String(form.get(p) ?? "").trim();
    if (v) mediciones[p] = v;
  }
  const cantidades = form.getAll("cantidad").map(String);
  const unidades = form.getAll("unidad").map(String);
  return {
    id: String(form.get("id")),
    estado: estado === "no_realizada" ? "no_realizada" : "hecha",
    notas: String(form.get("notas") ?? "").trim() || null,
    tareas: form.getAll("tareas").map(String),
    mediciones,
    transparencia_ok: form.has("transparencia_ok"),
    productos: form
      .getAll("producto")
      .map((p, i) => ({ producto: String(p).trim(), cantidad: cantidades[i] ?? "", unidad: unidades[i] ?? "" }))
      .filter((p) => p.producto !== ""),
    tratamientos: tratamientosDeFormulario(form),
    enviar_informe: estado !== "no_realizada" && form.has("enviar_informe"),
    fin: new Date().toISOString(),
    inicio: /^\d{4}-\d{2}-\d{2}T/.test(String(form.get("inicio") ?? "")) ? String(form.get("inicio")) : null,
  };
}

/**
 * Devuelve un mensaje si algo no cuadra, o null si se puede guardar.
 * Con la checklist de la piscina, también exige las tareas obligatorias.
 */
export function validarCierre(c: CierreVisita, checklist: TareaChecklist[] = []): string | null {
  if (c.estado === "no_realizada" && !c.notas) return "Escribe en la nota por qué no se ha podido hacer.";
  if (c.estado === "hecha") {
    const faltan = obligatoriasPendientes(checklist, c.tareas);
    if (faltan.length === 1) return `Falta la tarea obligatoria "${faltan[0].texto}".`;
    if (faltan.length > 1) return `Faltan tareas obligatorias: ${faltan.map((t) => t.texto).join(", ")}.`;
  }
  const avisoFito = validarTratamientos(c.tratamientos);
  if (avisoFito) return avisoFito;
  for (const [p, v] of Object.entries(c.mediciones)) {
    if (v && aNumero(v) === null) return `La medición "${p.replace("_", " ")}" no es un número. Revísala.`;
  }
  return null;
}
