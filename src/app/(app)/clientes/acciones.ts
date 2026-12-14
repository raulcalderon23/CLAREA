"use server";

import { revalidatePath } from "next/cache";
import { usuarioActual } from "@/lib/datos";

/** Dejar de repetir: se borran las visitas futuras pendientes del plan. */
export async function quitarPlan(form: FormData) {
  const { supabase, perfil } = await usuarioActual();
  // Programar y quitar visitas es cosa de la app de gestión.
  if (perfil.rol !== "admin") throw new Error("Solo desde la app de gestión.");
  const planId = String(form.get("plan_id"));
  const { error } = await supabase.rpc("quitar_plan", { plan: planId });
  if (error) throw new Error("No se pudo quitar: " + error.message);
  revalidatePath("/programa", "layout");
  revalidatePath("/jefe", "layout");
  revalidatePath(`/clientes/${form.get("cliente_id")}`, "layout");
}
