"use server";

import { revalidatePath } from "next/cache";
import { aNumero, type Parametro } from "@/lib/calidad-agua";
import { usuarioActual } from "@/lib/datos";
import { enviarInforme } from "@/lib/informe";
import { carneFito, leerSitio } from "@/lib/checklist-servidor";
import { filaTratamiento } from "@/lib/fitosanitarios";
import { PARAMETROS_VISITA, validarCierre, type CierreVisita } from "@/lib/cierre-visita";

type Resultado = { error?: string } | undefined;

/** "Corregir esta visita": la vuelve a dejar pendiente. */
export async function reabrirVisita(form: FormData) {
  const { supabase } = await usuarioActual();
  const id = String(form.get("id"));
  await supabase.from("visitas").update({ estado: "pendiente", fin: null }).eq("id", id);
  revalidarTodo(id);
}

/**
 * Guarda el cierre de una visita: estado, nota, tareas, mediciones y
 * productos. Se llama al pulsar "Hecha" y también al enviar lo que se
 * guardó en el móvil sin cobertura. No redirige: eso lo hace el móvil.
 */
export async function guardarCierre(c: CierreVisita): Promise<{ ok?: true; error?: string; aviso?: string }> {
  const { supabase, perfil } = await usuarioActual();
  const { data: visita, error: errorVisita } = await supabase
    .from("visitas")
    .select("piscina_id")
    .eq("id", c.id)
    .single();
  if (errorVisita) return { error: "No se encontró la visita: " + errorVisita.message };

  const sitio = await leerSitio(supabase, visita.piscina_id);
  const aviso = validarCierre(c, sitio.checklist);
  if (aviso) return { error: aviso };

  // Mediciones: una por visita. Se reemplaza la anterior si la había.
  const valores: Partial<Record<Parametro, number | null>> = {};
  for (const p of PARAMETROS_VISITA) valores[p] = aNumero(c.mediciones[p]);
  const transparencia = c.transparencia_ok ? true : null;
  const hayMedicion = Object.values(valores).some((v) => v !== null) || transparencia !== null;

  await supabase.from("mediciones").delete().eq("visita_id", c.id);
  if (hayMedicion) {
    const { error } = await supabase.from("mediciones").insert({
      empresa_id: perfil.empresa_id,
      piscina_id: visita.piscina_id,
      visita_id: c.id,
      medido_por: perfil.id,
      medido_en: c.fin,
      transparencia_ok: transparencia,
      ...valores,
    });
    if (error) return { error: "No se pudieron guardar las mediciones: " + error.message };
  }

  // Productos: se reemplaza la lista entera.
  await supabase.from("productos_aplicados").delete().eq("visita_id", c.id);
  if (c.productos.length > 0) {
    const { error } = await supabase.from("productos_aplicados").insert(
      c.productos.map((p) => ({
        empresa_id: perfil.empresa_id,
        visita_id: c.id,
        producto: p.producto,
        cantidad: aNumero(p.cantidad),
        unidad: p.unidad || null,
      }))
    );
    if (error) return { error: "No se pudieron guardar los productos: " + error.message };
  }

  // Tratamientos fitosanitarios (jardines): se reemplaza la lista entera.
  // Se copian el nombre y el carné del aplicador de ese momento.
  const tratamientos = c.tratamientos ?? [];
  if (sitio.tipo === "jardin" || tratamientos.length > 0) {
    await supabase.from("tratamientos_fito").delete().eq("visita_id", c.id);
    if (tratamientos.length > 0) {
      const carne = await carneFito(supabase, perfil.id);
      const { error } = await supabase.from("tratamientos_fito").insert(
        tratamientos.map((t) => ({
          empresa_id: perfil.empresa_id,
          piscina_id: visita.piscina_id,
          visita_id: c.id,
          aplicado_en: c.fin,
          aplicador_id: perfil.id,
          aplicador_nombre: perfil.nombre,
          carne_numero: carne,
          ...filaTratamiento(t),
        })),
      );
      if (error) {
        return {
          error: /tratamientos_fito/.test(error.message)
            ? "Falta aplicar la migración 0014 en Supabase para guardar tratamientos."
            : "No se pudieron guardar los tratamientos: " + error.message,
        };
      }
    }
  }

  const { error } = await supabase
    .from("visitas")
    .update({ estado: c.estado, notas: c.notas, tareas: c.tareas, fin: c.fin, ...(c.inicio ? { inicio: c.inicio } : {}) })
    .eq("id", c.id);
  if (error) return { error: "No se pudo guardar: " + error.message };

  // El informe no impide cerrar la visita: si falla, se puede reenviar luego.
  let avisoInforme: string | undefined;
  if (c.enviar_informe && c.estado === "hecha") {
    const r = await enviarInforme(supabase, c.id).catch((e) => ({ error: String(e) }));
    avisoInforme = "error" in r ? r.error : undefined;
  }

  revalidarTodo(c.id);
  return { ok: true, aviso: avisoInforme };
}

/** Botón "Enviar informe" de una visita ya hecha. */
export async function reenviarInforme(id: string): Promise<Resultado> {
  const { supabase } = await usuarioActual();
  const r = await enviarInforme(supabase, id);
  if (r.error || r.omitido) return { error: r.error ?? r.omitido };
  revalidarTodo(id);
  return { error: undefined };
}

function revalidarTodo(id: string) {
  revalidatePath("/programa", "layout");
  revalidatePath(`/visitas/${id}`);
}
