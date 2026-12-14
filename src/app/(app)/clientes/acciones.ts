"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { esFechaValida, esHoraValida } from "@/lib/fechas";
import { esFrecuencia, generarVisitas } from "@/lib/planes";

export async function programarVisita(form: FormData) {
  const { supabase, perfil } = await usuarioActual();
  const piscinaId = String(form.get("piscina_id"));
  const fechaPedida = String(form.get("fecha") ?? "");
  const fecha = esFechaValida(fechaPedida) ? fechaPedida : hoyEnEspana();
  // App del técnico: se programa sus propias visitas. Asignar a otros
  // técnicos será cosa de la app del jefe.
  const tecnicoId = perfil.id;
  const horaPedida = String(form.get("hora") ?? "");
  const hora = esHoraValida(horaPedida) ? horaPedida : null;

  const repetir = form.get("repetir");
  if (esFrecuencia(repetir)) {
    // Visita que se repite: se guarda el plan y se crean sus visitas.
    const { error } = await supabase.from("planes_visita").insert({
      empresa_id: perfil.empresa_id,
      piscina_id: piscinaId,
      tecnico_id: tecnicoId,
      frecuencia: repetir,
      hora,
      desde: fecha,
    });
    if (error) throw new Error("No se pudo guardar la visita que se repite: " + error.message);
    await generarVisitas(supabase, hoyEnEspana());
    revalidatePath("/programa", "layout");
    revalidatePath(`/clientes/${form.get("cliente_id")}`, "layout");
    redirect(`/programa/semana?desde=${fecha}`);
  }

  const { count } = await supabase
    .from("visitas")
    .select("id", { count: "exact", head: true })
    .eq("fecha", fecha)
    .eq("tecnico_id", tecnicoId);

  await supabase.from("visitas").insert({
    empresa_id: perfil.empresa_id,
    piscina_id: piscinaId,
    tecnico_id: tecnicoId,
    fecha,
    hora,
    orden: (count ?? 0) + 1,
  });
  revalidatePath("/programa", "layout");
  redirect(`/programa/semana?desde=${fecha}`);
}

/** Dejar de repetir: se borran las visitas futuras pendientes del plan. */
export async function quitarPlan(form: FormData) {
  const { supabase } = await usuarioActual();
  const planId = String(form.get("plan_id"));
  const { error } = await supabase.rpc("quitar_plan", { plan: planId });
  if (error) throw new Error("No se pudo quitar: " + error.message);
  revalidatePath("/programa", "layout");
  revalidatePath("/jefe", "layout");
  revalidatePath(`/clientes/${form.get("cliente_id")}`, "layout");
}
