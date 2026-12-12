"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/datos";
import type { EstadoVisita } from "@/lib/visitas";

/** El técnico cierra la visita: hecha o no realizada, con una nota para el jefe. */
export async function cerrarVisita(_: { error?: string } | undefined, form: FormData) {
  const { supabase } = await usuarioActual();
  const id = String(form.get("id"));
  const estado = String(form.get("estado")) as EstadoVisita;
  const notas = String(form.get("notas") ?? "").trim() || null;

  if (!["hecha", "no_realizada", "pendiente"].includes(estado)) return { error: "Estado no válido." };
  if (estado === "no_realizada" && !notas) return { error: "Escribe por qué no se ha podido hacer." };

  const { error } = await supabase
    .from("visitas")
    .update({ estado, notas, fin: estado === "pendiente" ? null : new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: "No se pudo guardar: " + error.message };

  revalidatePath("/hoy");
  revalidatePath("/semana");
  revalidatePath(`/visitas/${id}`);
  if (estado !== "pendiente") redirect("/hoy");
}
