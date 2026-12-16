"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hoyEnEspana, jefeActual } from "@/lib/datos";
import { esFechaValida, esHoraValida } from "@/lib/fechas";
import { esFrecuencia, esFrecuenciaInvierno, generarVisitas } from "@/lib/planes";

const textoO = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

function refrescar() {
  revalidatePath("/jefe", "layout");
  revalidatePath("/programa", "layout");
}

/** Nueva invitación para un técnico (devuelve el código). */
export async function invitar(form: FormData) {
  const { supabase } = await jefeActual();
  const { error } = await supabase.rpc("crear_invitacion", { para: textoO(form, "para") });
  if (error) throw new Error("No se pudo crear la invitación: " + error.message);
  revalidatePath("/jefe/equipo");
}

export async function borrarInvitacion(form: FormData) {
  const { supabase } = await jefeActual();
  await supabase.from("invitaciones").delete().eq("id", String(form.get("id")));
  revalidatePath("/jefe/equipo");
}

/** Cambia el técnico de una visita (y, si se indica, el día y la hora). */
export async function asignarVisita(form: FormData) {
  const { supabase } = await jefeActual();
  const id = String(form.get("id"));
  const cambios: Record<string, string | null> = { tecnico_id: textoO(form, "tecnico_id") };
  const fecha = textoO(form, "fecha");
  if (esFechaValida(fecha)) cambios.fecha = fecha;
  if (form.has("hora")) {
    const hora = textoO(form, "hora");
    cambios.hora = esHoraValida(hora) ? hora : null;
  }
  const { error } = await supabase.from("visitas").update(cambios).eq("id", id);
  if (error) throw new Error("No se pudo asignar: " + error.message);
  refrescar();
}

/** Cambia el técnico de una visita fija y de sus visitas pendientes futuras. */
export async function asignarPlan(form: FormData) {
  const { supabase } = await jefeActual();
  const planId = String(form.get("plan_id"));
  const tecnicoId = textoO(form, "tecnico_id");
  const { error } = await supabase.from("planes_visita").update({ tecnico_id: tecnicoId }).eq("id", planId);
  if (error) throw new Error("No se pudo asignar: " + error.message);
  await supabase
    .from("visitas")
    .update({ tecnico_id: tecnicoId })
    .eq("plan_id", planId)
    .eq("estado", "pendiente")
    .gte("fecha", hoyEnEspana());
  refrescar();
}

/** El jefe programa una visita (o una visita fija) para cualquier técnico. */
export async function programarVisitaEquipo(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  const piscinaId = String(form.get("piscina_id") ?? "");
  if (!piscinaId) throw new Error("Elige una piscina.");
  const fechaPedida = textoO(form, "fecha");
  const fecha = esFechaValida(fechaPedida) ? fechaPedida : hoyEnEspana();
  const horaPedida = textoO(form, "hora");
  const hora = esHoraValida(horaPedida) ? horaPedida : null;
  const tecnicoId = textoO(form, "tecnico_id");
  const repetir = form.get("repetir");

  if (esFrecuencia(repetir)) {
    // Solo se manda si cambia en invierno: así funciona aunque falte la migración 0014.
    const invierno = form.get("frecuencia_invierno");
    const { error } = await supabase.from("planes_visita").insert({
      empresa_id: perfil.empresa_id,
      piscina_id: piscinaId,
      tecnico_id: tecnicoId,
      frecuencia: repetir,
      hora,
      desde: fecha,
      ...(esFrecuenciaInvierno(invierno) && invierno !== repetir ? { frecuencia_invierno: invierno } : {}),
    });
    if (error) throw new Error("No se pudo guardar la visita fija: " + error.message);
    await generarVisitas(supabase, hoyEnEspana());
  } else {
    const { error } = await supabase.from("visitas").insert({
      empresa_id: perfil.empresa_id,
      piscina_id: piscinaId,
      tecnico_id: tecnicoId,
      fecha,
      hora,
      orden: 999, // al final del día; el técnico puede reordenar
    });
    if (error) throw new Error("No se pudo programar: " + error.message);
  }
  refrescar();
  redirect(`/jefe/asignar?desde=${fecha}`);
}

/** Hace jefe a un técnico o al revés. No se puede cambiar uno mismo (siempre queda un jefe). */
export async function cambiarRol(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  const id = String(form.get("id") ?? "");
  const rol = form.get("rol");
  if (!id || id === perfil.id || (rol !== "admin" && rol !== "tecnico")) return;
  const { error } = await supabase.from("perfiles").update({ rol }).eq("id", id);
  if (error) throw new Error("No se pudo cambiar el rol: " + error.message);
  revalidatePath("/jefe/equipo");
}

/**
 * Saca a alguien del equipo: deja de ver los datos de la empresa y sus
 * visitas y visitas fijas se quedan sin técnico (para repartirlas).
 */
export async function quitarMiembro(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  const id = String(form.get("id") ?? "");
  if (!id || id === perfil.id) return;
  const { error } = await supabase.from("perfiles").delete().eq("id", id);
  if (error) throw new Error("No se pudo quitar: " + error.message);
  refrescar();
  redirect("/jefe/equipo");
}

/** Nº de carné de aplicador de fitosanitarios de una persona del equipo. */
export async function guardarCarne(form: FormData) {
  const { supabase } = await jefeActual();
  const id = String(form.get("id") ?? "");
  const carne = String(form.get("carne_fito") ?? "").trim().slice(0, 40) || null;
  if (!id) return;
  const { error } = await supabase.from("perfiles").update({ carne_fito: carne }).eq("id", id);
  if (error) {
    throw new Error(
      /carne_fito/.test(error.message) ? "Falta aplicar la migración 0014 en Supabase." : "No se pudo guardar: " + error.message,
    );
  }
  revalidatePath("/jefe/equipo");
}

/**
 * Lluvia (como el "rain delay" de los programas de jardinería): pasa las
 * visitas pendientes de un día a otro, solo jardines o todas.
 */
export async function aplazarVisitas(form: FormData) {
  const { supabase } = await jefeActual();
  const dia = textoO(form, "dia");
  const aDia = textoO(form, "a_dia");
  if (!esFechaValida(dia) || !esFechaValida(aDia) || dia === aDia) throw new Error("Elige dos días distintos.");
  const servicio = form.get("servicio") === "jardin" ? "jardin" : form.get("servicio") === "piscina" ? "piscina" : null;
  const { data, error } = await supabase.rpc("aplazar_visitas", { dia, a_dia: aDia, servicio_sitio: servicio });
  if (error) {
    throw new Error(
      /aplazar_visitas/.test(error.message) ? "Falta aplicar la migración 0015 en Supabase." : "No se pudo mover: " + error.message,
    );
  }
  refrescar();
  redirect(`/jefe/asignar?desde=${aDia}&aplazadas=${Number(data) || 0}&de=${dia}`);
}
