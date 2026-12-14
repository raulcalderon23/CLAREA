"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { equipo, hoyEnEspana, jefeActual } from "@/lib/datos";
import { esFechaValida, lunesDe, sumarDias } from "@/lib/fechas";
import type { Punto } from "@/lib/geo";
import { generarVisitas, type Frecuencia } from "@/lib/planes";
import { repartir, type TecnicoReparto } from "@/lib/reparto";
import { COLUMNAS_UBICACION, coordenadasPiscinas, type PiscinaUbicable } from "@/lib/ubicaciones";

/** Visitas por semana de cada tipo de visita fija (para medir la carga). */
const PESO: Record<Frecuencia, number> = { semanal: 1, quincenal: 0.5, mensual: 0.25 };

type PlanR = { id: string; frecuencia: Frecuencia; tecnico_id: string | null; piscinas: PiscinaUbicable | null };
type VisitaR = { id: string; fecha: string; tecnico_id: string | null; piscinas: PiscinaUbicable | null };

/**
 * Reparte automáticamente lo que está sin técnico:
 * 1. Las visitas fijas sin técnico (y sus visitas pendientes).
 * 2. Las visitas sueltas sin técnico de la semana, día a día.
 * Cada técnico se queda con su zona, sin pasarse de carga, y quien ya
 * conoce la piscina tiene preferencia. Lo ya asignado no se toca.
 */
export async function repartirAutomatico(form: FormData) {
  const { supabase } = await jefeActual();
  const hoy = hoyEnEspana();
  const pedido = String(form.get("lunes") ?? "");
  const lunes = lunesDe(esFechaValida(pedido) ? pedido : hoy);
  const desde = lunes > hoy ? lunes : hoy;
  const domingo = sumarDias(lunes, 6);

  const personas = await equipo(supabase);
  const tecnicosSolo = personas.filter((p) => p.rol === "tecnico");
  // Autónomo o jefe sin técnicos: se lo reparte el propio jefe.
  const quienes = (tecnicosSolo.length ? tecnicosSolo : personas).map((p) => p.id);
  if (!quienes.length) redirect(`/jefe/asignar?desde=${lunes}`);

  const [{ data: planes }, { data: semana }, { data: historial }] = await Promise.all([
    supabase
      .from("planes_visita")
      .select(`id, frecuencia, tecnico_id, piscinas(${COLUMNAS_UBICACION})`)
      .eq("activo", true)
      .returns<PlanR[]>(),
    supabase
      .from("visitas")
      .select(`id, fecha, tecnico_id, piscinas(${COLUMNAS_UBICACION})`)
      .gte("fecha", desde)
      .lte("fecha", domingo)
      .eq("estado", "pendiente")
      .returns<VisitaR[]>(),
    supabase
      .from("visitas")
      .select("piscina_id, tecnico_id, fecha")
      .not("tecnico_id", "is", null)
      .neq("estado", "pendiente")
      .gte("fecha", sumarDias(hoy, -120))
      .order("fecha", { ascending: false })
      .returns<{ piscina_id: string; tecnico_id: string; fecha: string }[]>(),
  ]);

  // Quién fue por última vez a cada piscina (si sigue en el equipo).
  const habitual = new Map<string, string>();
  for (const h of historial ?? []) {
    if (!habitual.has(h.piscina_id) && quienes.includes(h.tecnico_id)) habitual.set(h.piscina_id, h.tecnico_id);
  }

  const listaPlanes = planes ?? [];
  const listaSemana = semana ?? [];
  const planesLibres = listaPlanes.filter((p) => !p.tecnico_id && p.piscinas);
  const visitasLibres = listaSemana.filter((v) => !v.tecnico_id && v.piscinas);
  if (!planesLibres.length && !visitasLibres.length) {
    redirect(`/jefe/asignar?desde=${lunes}&repartidas=0`);
  }

  // Ubicaciones: primero las de lo que hay que repartir (se buscan si faltan).
  const coords = await coordenadasPiscinas(
    supabase,
    [...planesLibres, ...visitasLibres, ...listaPlanes, ...listaSemana].map((x) => x.piscinas),
    15,
  );
  const punto = (p: PiscinaUbicable | null): Punto | null => (p && coords.get(p.id)) || null;
  let sinSitio = 0;

  // 1. Visitas fijas: carga = visitas por semana de las fijas de cada uno.
  let fijas = 0;
  if (planesLibres.length) {
    const tecnicos: TecnicoReparto[] = quienes.map((id) => {
      const suyos = listaPlanes.filter((p) => p.tecnico_id === id);
      return {
        id,
        carga: suyos.reduce((s, p) => s + PESO[p.frecuencia], 0),
        puntos: suyos.map((p) => punto(p.piscinas)).filter((x): x is Punto => !!x),
      };
    });
    const reparto = repartir(
      tecnicos,
      planesLibres.map((p) => ({
        id: p.id,
        punto: punto(p.piscinas),
        peso: PESO[p.frecuencia],
        habitual: habitual.get(p.piscinas!.id),
      })),
    );
    sinSitio += planesLibres.filter((p) => !punto(p.piscinas)).length;
    for (const [planId, tecnicoId] of reparto) {
      const { error } = await supabase.from("planes_visita").update({ tecnico_id: tecnicoId }).eq("id", planId);
      if (error) continue;
      await supabase
        .from("visitas")
        .update({ tecnico_id: tecnicoId })
        .eq("plan_id", planId)
        .eq("estado", "pendiente")
        .is("tecnico_id", null)
        .gte("fecha", hoy);
      fijas++;
    }
    await generarVisitas(supabase, hoy);
  }

  // 2. Visitas sueltas de la semana, día a día (lo de las fijas ya está puesto).
  let sueltas = 0;
  const { data: ahora } = await supabase
    .from("visitas")
    .select(`id, fecha, tecnico_id, piscinas(${COLUMNAS_UBICACION})`)
    .gte("fecha", desde)
    .lte("fecha", domingo)
    .eq("estado", "pendiente")
    .returns<VisitaR[]>();
  const dias = [...new Set((ahora ?? []).filter((v) => !v.tecnico_id).map((v) => v.fecha))];
  for (const dia of dias) {
    const delDia = (ahora ?? []).filter((v) => v.fecha === dia);
    const libres = delDia.filter((v) => !v.tecnico_id && v.piscinas);
    const tecnicos: TecnicoReparto[] = quienes.map((id) => {
      const suyas = delDia.filter((v) => v.tecnico_id === id);
      return {
        id,
        carga: suyas.length,
        puntos: suyas.map((v) => punto(v.piscinas)).filter((x): x is Punto => !!x),
      };
    });
    const reparto = repartir(
      tecnicos,
      libres.map((v) => ({ id: v.id, punto: punto(v.piscinas), peso: 1, habitual: habitual.get(v.piscinas!.id) })),
    );
    sinSitio += libres.filter((v) => !punto(v.piscinas)).length;
    for (const [visitaId, tecnicoId] of reparto) {
      const { error } = await supabase
        .from("visitas")
        .update({ tecnico_id: tecnicoId })
        .eq("id", visitaId)
        .is("tecnico_id", null);
      if (!error) sueltas++;
    }
  }

  revalidatePath("/jefe", "layout");
  revalidatePath("/programa", "layout");
  redirect(`/jefe/asignar?desde=${lunes}&repartidas=${sueltas}&fijas=${fijas}&sinsitio=${sinSitio}`);
}
