/**
 * Checklist de tareas de cada piscina.
 *
 * La lista estándar es TAREAS_PISCINA. El jefe puede quitar tareas, añadir
 * las suyas y marcar algunas como obligatorias (sin ellas no se puede cerrar
 * la visita como "hecha").
 *
 * En la visita se guarda el id de cada tarea hecha. Las tareas propias usan
 * su texto como id, así el historial se lee bien aunque luego se cambie la
 * checklist.
 */
import { z } from "zod";
import { TAREAS_PISCINA } from "@/lib/piscinas";

export type TareaChecklist = { id: string; texto: string; obligatoria: boolean };

export const MAX_TAREAS = 40;

const esquema = z
  .array(
    z.object({
      id: z.string().trim().min(1).max(120),
      texto: z.string().trim().min(1).max(120),
      obligatoria: z.boolean().default(false),
    }),
  )
  .max(MAX_TAREAS);

export const CHECKLIST_ESTANDAR: TareaChecklist[] = TAREAS_PISCINA.map((t) => ({ ...t, obligatoria: false }));

const textoEstandar = new Map<string, string>(TAREAS_PISCINA.map((t) => [t.id, t.texto]));

/** Checklist de una piscina a partir de lo guardado (null o datos raros → la estándar). */
export function checklistDePiscina(guardada: unknown): TareaChecklist[] {
  if (guardada == null) return CHECKLIST_ESTANDAR;
  const r = esquema.safeParse(guardada);
  return r.success ? r.data : CHECKLIST_ESTANDAR;
}

/** Texto de una tarea hecha, sea estándar o propia. */
export const textoTarea = (id: string) => textoEstandar.get(id) ?? id;

/** Tareas obligatorias que faltan por marcar. */
export function obligatoriasPendientes(checklist: TareaChecklist[], hechas: string[]) {
  return checklist.filter((t) => t.obligatoria && !hechas.includes(t.id));
}

/**
 * Lee la checklist que manda el editor del jefe (JSON en el campo "checklist").
 * Devuelve null si es igual a la estándar, para que siga las mejoras futuras.
 */
export function leerChecklistDeFormulario(
  form: FormData,
): { ok: true; checklist: TareaChecklist[] | null } | { ok: false; error: string } {
  let crudo: unknown;
  try {
    crudo = JSON.parse(String(form.get("checklist") ?? "[]"));
  } catch {
    return { ok: false, error: "La checklist no se ha podido leer." };
  }
  const r = esquema.safeParse(crudo);
  if (!r.success) return { ok: false, error: `Revisa las tareas (máximo ${MAX_TAREAS}, sin textos vacíos).` };

  // Sin duplicados: la misma tarea dos veces confunde al técnico.
  const vistas = new Set<string>();
  const checklist = r.data.filter((t) => !vistas.has(t.id) && vistas.add(t.id));
  if (checklist.length === 0) return { ok: false, error: "Deja al menos una tarea." };

  const igualQueEstandar =
    checklist.length === CHECKLIST_ESTANDAR.length &&
    checklist.every((t, i) => t.id === CHECKLIST_ESTANDAR[i].id && !t.obligatoria);
  return { ok: true, checklist: igualQueEstandar ? null : checklist };
}
