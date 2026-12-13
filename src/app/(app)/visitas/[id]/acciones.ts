"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aNumero, type Parametro } from "@/lib/calidad-agua";
import { usuarioActual } from "@/lib/datos";
import { esFechaValida, esHoraValida } from "@/lib/fechas";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES } from "@/lib/piscinas";
import type { EstadoVisita } from "@/lib/visitas";

type Resultado = { error?: string } | undefined;

/**
 * El técnico cierra la visita: hecha o no realizada, con mediciones,
 * tareas, productos y una nota para el jefe. "pendiente" la reabre.
 */
export async function cerrarVisita(_: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await usuarioActual();
  const id = String(form.get("id"));
  const estado = String(form.get("estado")) as EstadoVisita;
  const notas = String(form.get("notas") ?? "").trim() || null;

  if (!["hecha", "no_realizada", "pendiente"].includes(estado)) return { error: "Estado no válido." };
  if (estado === "no_realizada" && !notas) return { error: "Escribe en la nota por qué no se ha podido hacer." };

  if (estado === "pendiente") {
    const { error } = await supabase.from("visitas").update({ estado, fin: null }).eq("id", id);
    if (error) return { error: "No se pudo reabrir: " + error.message };
    revalidarTodo(id);
    return;
  }

  const { data: visita, error: errorVisita } = await supabase
    .from("visitas")
    .select("piscina_id")
    .eq("id", id)
    .single();
  if (errorVisita) return { error: "No se encontró la visita: " + errorVisita.message };

  // Mediciones: una por visita. Se reemplaza la anterior si la había.
  const valores: Partial<Record<Parametro, number | null>> = {};
  for (const p of [...MEDICIONES_PRINCIPALES, ...MEDICIONES_EXTRA]) {
    const n = aNumero(form.get(p) as string | null);
    if (form.has(p) && String(form.get(p)).trim() !== "" && n === null) {
      return { error: "Hay una medición que no es un número. Revísala." };
    }
    valores[p] = n;
  }
  const transparencia = form.has("transparencia_ok") ? true : null;
  const hayMedicion = Object.values(valores).some((v) => v !== null) || transparencia !== null;

  await supabase.from("mediciones").delete().eq("visita_id", id);
  if (hayMedicion) {
    const { error } = await supabase.from("mediciones").insert({
      empresa_id: perfil.empresa_id,
      piscina_id: visita.piscina_id,
      visita_id: id,
      medido_por: perfil.id,
      transparencia_ok: transparencia,
      ...valores,
    });
    if (error) return { error: "No se pudieron guardar las mediciones: " + error.message };
  }

  // Productos: se reemplaza la lista entera.
  const nombres = form.getAll("producto").map(String);
  const cantidades = form.getAll("cantidad").map(String);
  const unidades = form.getAll("unidad").map(String);
  const productos = nombres
    .map((producto, i) => ({
      empresa_id: perfil.empresa_id,
      visita_id: id,
      producto: producto.trim(),
      cantidad: aNumero(cantidades[i]),
      unidad: unidades[i] || null,
    }))
    .filter((p) => p.producto !== "");
  await supabase.from("productos_aplicados").delete().eq("visita_id", id);
  if (productos.length > 0) {
    const { error } = await supabase.from("productos_aplicados").insert(productos);
    if (error) return { error: "No se pudieron guardar los productos: " + error.message };
  }

  const { error } = await supabase
    .from("visitas")
    .update({
      estado,
      notas,
      tareas: form.getAll("tareas").map(String),
      fin: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: "No se pudo guardar: " + error.message };

  revalidarTodo(id);
  redirect("/programa/hoy");
}

/** Cambia el día o la hora de una visita pendiente. */
export async function reprogramarVisita(id: string, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase } = await usuarioActual();
  const fecha = String(form.get("fecha") ?? "");
  const hora = String(form.get("hora") ?? "");
  if (!esFechaValida(fecha)) return { error: "Elige un día." };
  const { error } = await supabase
    .from("visitas")
    .update({ fecha, hora: esHoraValida(hora) ? hora : null })
    .eq("id", id);
  if (error) return { error: "No se pudo cambiar: " + error.message };
  revalidarTodo(id);
  redirect(`/programa/semana?desde=${fecha}`);
}

function revalidarTodo(id: string) {
  revalidatePath("/programa", "layout");
  revalidatePath(`/visitas/${id}`);
}
