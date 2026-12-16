"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aNumero } from "@/lib/calidad-agua";
import { hoyEnEspana, jefeActual } from "@/lib/datos";
import { esFechaValida, esHoraValida } from "@/lib/fechas";
import { enviarPresupuesto as enviarEmail } from "@/lib/presupuesto-email";
import { esEstadoTrabajo, IVA_POR_DEFECTO, lineasDeFormulario, SIGUIENTES, type EstadoTrabajo } from "@/lib/trabajos";

type Resultado = { error?: string } | undefined;

const texto = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

function refrescar(id?: string) {
  revalidatePath("/jefe/trabajos");
  if (id) revalidatePath(`/jefe/trabajos/${id}`);
}

const errorTabla = (m: string) =>
  /trabajo/.test(m) && /exist|schema cache|relation/i.test(m) ? "Falta aplicar la migración 0012 en Supabase." : m;

/** Crea (id null) o edita un trabajo con sus líneas de presupuesto. */
export async function guardarTrabajo(id: string | null, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await jefeActual();
  const piscinaId = texto(form, "piscina_id");
  const titulo = texto(form, "titulo");
  if (!piscinaId) return { error: "Elige la piscina." };
  if (!titulo) return { error: "Ponle un título al trabajo (p. ej. Cambio de arena del filtro)." };
  const leidas = lineasDeFormulario(form);
  if (!leidas.ok) return { error: leidas.error };

  const iva = aNumero(texto(form, "iva")) ?? IVA_POR_DEFECTO;
  const validez = Math.round(aNumero(texto(form, "validez_dias")) ?? 30);
  if (iva < 0 || iva > 30) return { error: "El IVA tiene que estar entre 0 y 30 %." };
  if (validez < 1 || validez > 365) return { error: "La validez tiene que estar entre 1 y 365 días." };

  const datos = {
    piscina_id: piscinaId,
    titulo: titulo.slice(0, 200),
    descripcion: texto(form, "descripcion")?.slice(0, 4000) ?? null,
    iva,
    validez_dias: validez,
  };

  let trabajoId = id;
  if (id) {
    const { error } = await supabase.from("trabajos").update(datos).eq("id", id);
    if (error) return { error: "No se pudo guardar: " + errorTabla(error.message) };
  } else {
    const { data, error } = await supabase
      .from("trabajos")
      .insert({ ...datos, empresa_id: perfil.empresa_id, creado_por: perfil.id, incidencia_id: texto(form, "incidencia_id") })
      .select("id")
      .single();
    if (error) return { error: "No se pudo crear: " + errorTabla(error.message) };
    trabajoId = data.id;
  }

  // Líneas: se reemplaza la lista entera.
  await supabase.from("trabajo_lineas").delete().eq("trabajo_id", trabajoId);
  if (leidas.lineas.length > 0) {
    const { error } = await supabase.from("trabajo_lineas").insert(
      // "opcional" solo se manda si lo es: así funciona aunque falte la migración 0015.
      leidas.lineas.map(({ opcional, ...l }, orden) => ({
        ...l,
        ...(opcional ? { opcional: true } : {}),
        orden,
        empresa_id: perfil.empresa_id,
        trabajo_id: trabajoId,
      }))
    );
    if (error) return { error: "Se guardó el trabajo, pero no las líneas: " + error.message };
  }

  refrescar(trabajoId!);
  redirect(`/jefe/trabajos/${trabajoId}`);
}

/** Pasa el trabajo a otro estado (aceptado, rechazado, hecho…). */
export async function cambiarEstado(form: FormData) {
  const { supabase } = await jefeActual();
  const id = String(form.get("id"));
  const nuevo = form.get("estado");
  if (!esEstadoTrabajo(nuevo)) return;

  const { data: actual } = await supabase.from("trabajos").select("estado").eq("id", id).single<{ estado: EstadoTrabajo }>();
  if (!actual || !SIGUIENTES[actual.estado].includes(nuevo)) return;

  const ahora = new Date().toISOString();
  const marcas: Record<string, string | null> = {};
  if (nuevo === "aceptado" || nuevo === "rechazado") marcas.decidido_en = ahora;
  if (nuevo === "hecho") marcas.hecho_en = ahora;
  if (nuevo === "borrador") Object.assign(marcas, { enviado_en: null, decidido_en: null });
  if (nuevo === "enviado" && actual.estado === "borrador") marcas.enviado_en = ahora;

  await supabase.from("trabajos").update({ estado: nuevo, ...marcas }).eq("id", id);
  refrescar(id);
}

/** Envía el presupuesto por email al cliente y lo marca como enviado. */
export async function enviarPresupuesto(id: string): Promise<Resultado> {
  const { supabase } = await jefeActual();
  const r = await enviarEmail(supabase, id);
  if (r.error || r.omitido) return { error: r.error ?? r.omitido };
  refrescar(id);
  return { error: undefined };
}

/** Programa la visita en la que se hará el trabajo. Si aún era presupuesto, lo da por aceptado. */
export async function programarTrabajo(id: string, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await jefeActual();
  const fecha = texto(form, "fecha");
  const hora = texto(form, "hora");
  if (!esFechaValida(fecha)) return { error: "Elige el día." };
  if (fecha < hoyEnEspana()) return { error: "El día ya ha pasado." };

  const { data: t } = await supabase
    .from("trabajos")
    .select("piscina_id, estado")
    .eq("id", id)
    .single<{ piscina_id: string; estado: EstadoTrabajo }>();
  if (!t) return { error: "No se encontró el trabajo." };
  if (t.estado === "rechazado" || t.estado === "hecho") return { error: "Este trabajo ya está cerrado." };

  const { error } = await supabase.from("visitas").insert({
    empresa_id: perfil.empresa_id,
    piscina_id: t.piscina_id,
    tecnico_id: texto(form, "tecnico_id"),
    trabajo_id: id,
    fecha,
    hora: esHoraValida(hora) ? hora : null,
    orden: 999,
  });
  if (error) return { error: "No se pudo programar: " + error.message };

  if (t.estado !== "aceptado") {
    await supabase.from("trabajos").update({ estado: "aceptado", decidido_en: new Date().toISOString() }).eq("id", id);
  }
  refrescar(id);
  revalidatePath("/jefe", "layout");
  revalidatePath("/programa", "layout");
  return { error: undefined };
}

/** Borra un presupuesto que no ha salido adelante (borrador o rechazado). */
export async function borrarTrabajo(form: FormData) {
  const { supabase } = await jefeActual();
  const id = String(form.get("id"));
  await supabase.from("trabajos").delete().eq("id", id).in("estado", ["borrador", "rechazado"]);
  refrescar();
  redirect("/jefe/trabajos");
}
