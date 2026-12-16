/**
 * Checklist de tareas de cada piscina o jardín.
 *
 * La lista estándar depende del tipo (TAREAS_PISCINA o TAREAS_JARDIN). El jefe puede quitar tareas, añadir
 * las suyas y marcar algunas como obligatorias (sin ellas no se puede cerrar
 * la visita como "hecha").
 *
 * En la visita se guarda el id de cada tarea hecha. Las tareas propias usan
 * su texto como id, así el historial se lee bien aunque luego se cambie la
 * checklist.
 */
import { z } from "zod";
import { SITIOS, type TipoSitio } from "@/lib/servicios";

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

/** Lista estándar de Clarea para una piscina o un jardín. */
export const checklistEstandar = (tipo: TipoSitio = "piscina"): TareaChecklist[] =>
  SITIOS[tipo].tareas.map((t) => ({ ...t, obligatoria: false }));

// Los ids estándar de piscina y jardín no se repiten, así vale un solo mapa.
const textoEstandar = new Map<string, string>(
  [...SITIOS.piscina.tareas, ...SITIOS.jardin.tareas].map((t) => [t.id, t.texto]),
);

/** Checklist de un sitio a partir de lo guardado (null o datos raros → la estándar). */
export function checklistDeSitio(guardada: unknown, tipo: TipoSitio = "piscina"): TareaChecklist[] {
  if (guardada == null) return checklistEstandar(tipo);
  const r = esquema.safeParse(guardada);
  return r.success ? r.data : checklistEstandar(tipo);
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
  tipo: TipoSitio = "piscina",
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

  const estandar = checklistEstandar(tipo);
  const igualQueEstandar =
    checklist.length === estandar.length && checklist.every((t, i) => t.id === estandar[i].id && !t.obligatoria);
  return { ok: true, checklist: igualQueEstandar ? null : checklist };
}
