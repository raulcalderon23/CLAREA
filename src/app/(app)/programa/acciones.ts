"use server";

import { revalidatePath } from "next/cache";
import { usuarioActual } from "@/lib/datos";
import { esFechaValida } from "@/lib/fechas";

/**
 * Sube o baja una visita en la ruta del día. Solo se mueve entre visitas
 * con la misma hora (las que tienen hora van por orden de hora).
 */
export async function moverVisita(form: FormData) {
  const { supabase, perfil } = await usuarioActual();
  const id = String(form.get("id"));
  const fecha = String(form.get("fecha"));
  const sube = form.get("direccion") === "arriba";
  if (!esFechaValida(fecha)) return;

  const { data: visitas, error } = await supabase
    .from("visitas")
    .select("id, hora, orden")
    .eq("fecha", fecha)
    .eq("tecnico_id", perfil.id)
    .order("hora", { nullsFirst: false })
    .order("orden")
    .order("creado_en");
  if (error || !visitas) throw new Error("No se pudo cambiar el orden: " + error?.message);

  const i = visitas.findIndex((v) => v.id === id);
  const j = sube ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= visitas.length || visitas[i].hora !== visitas[j].hora) return;
  [visitas[i], visitas[j]] = [visitas[j], visitas[i]];

  // Se renumera todo el día (1, 2, 3…) para que el orden quede claro.
  const cambios = visitas
    .map((v, n) => ({ id: v.id, orden: n + 1, antes: v.orden }))
    .filter((v) => v.orden !== v.antes);
  const resultados = await Promise.all(
    cambios.map((v) => supabase.from("visitas").update({ orden: v.orden }).eq("id", v.id)),
  );
  const fallo = resultados.find((r) => r.error);
  if (fallo) throw new Error("No se pudo cambiar el orden: " + fallo.error?.message);

  revalidatePath("/programa", "layout");
}
