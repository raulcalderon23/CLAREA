"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { jefeActual } from "@/lib/datos";
import { ESTADOS_CRM, esEstadoCrm, esOrigen, esTipoNota } from "@/lib/crm";
import { esFechaValida } from "@/lib/fechas";

const texto = (f: FormData, k: string, max = 300) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
};

const datosContacto = (form: FormData) => ({
  nombre: texto(form, "nombre", 200),
  organizacion: texto(form, "organizacion", 200),
  telefono: texto(form, "telefono", 60),
  email: texto(form, "email", 200),
  municipio: texto(form, "municipio", 120),
  piscinas: texto(form, "piscinas", 50),
  origen: esOrigen(form.get("origen")) ? String(form.get("origen")) : "manual",
  notas: texto(form, "notas", 4000),
});

function refrescar(id?: string) {
  revalidatePath("/jefe/crm");
  if (id) revalidatePath(`/jefe/crm/${id}`);
  revalidatePath("/jefe");
}

export type ResultadoCrm = { error?: string } | undefined;

export async function crearContacto(_: ResultadoCrm, form: FormData): Promise<ResultadoCrm> {
  const { supabase, perfil } = await jefeActual();
  const datos = datosContacto(form);
  if (!datos.nombre) return { error: "Pon al menos un nombre." };
  const fecha = texto(form, "proxima_fecha", 10);
  const { data, error } = await supabase
    .from("crm_contactos")
    .insert({
      empresa_id: perfil.empresa_id,
      ...datos,
      responsable_id: perfil.id,
      proxima_accion: texto(form, "proxima_accion"),
      proxima_fecha: esFechaValida(fecha) ? fecha : null,
    })
    .select("id")
    .single();
  if (error) return { error: "No se pudo guardar. ¿Falta pegar la migración 0010? (" + error.message + ")" };
  refrescar();
  redirect(`/jefe/crm/${data.id}`);
}

export async function editarContacto(_: ResultadoCrm, form: FormData): Promise<ResultadoCrm> {
  const { supabase } = await jefeActual();
  const id = String(form.get("id"));
  const datos = datosContacto(form);
  if (!datos.nombre) return { error: "El nombre no puede quedar vacío." };
  const { error } = await supabase
    .from("crm_contactos")
    .update({ ...datos, actualizado_en: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: "No se pudo guardar: " + error.message };
  refrescar(id);
  redirect(`/jefe/crm/${id}`);
}

/** Cambia el estado y lo apunta en el historial. */
export async function cambiarEstado(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  const id = String(form.get("id"));
  const estado = form.get("estado");
  if (!esEstadoCrm(estado)) return;
  const { error } = await supabase
    .from("crm_contactos")
    .update({ estado, actualizado_en: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error("No se pudo cambiar el estado: " + error.message);
  await supabase.from("crm_notas").insert({
    empresa_id: perfil.empresa_id,
    contacto_id: id,
    tipo: "estado",
    texto: `Pasa a "${ESTADOS_CRM[estado].texto}"`,
    autor_id: perfil.id,
  });
  refrescar(id);
}

/** Próxima acción (recordatorio). Vacía = nada pendiente. */
export async function guardarProxima(form: FormData) {
  const { supabase } = await jefeActual();
  const id = String(form.get("id"));
  const limpiar = form.get("hecho") === "1";
  const fecha = texto(form, "proxima_fecha", 10);
  const { error } = await supabase
    .from("crm_contactos")
    .update({
      proxima_accion: limpiar ? null : texto(form, "proxima_accion"),
      proxima_fecha: limpiar || !esFechaValida(fecha) ? null : fecha,
      actualizado_en: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error("No se pudo guardar: " + error.message);
  refrescar(id);
}

export async function anadirNota(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  const id = String(form.get("id"));
  const contenido = texto(form, "texto", 4000);
  if (!contenido) return;
  const tipo = esTipoNota(form.get("tipo")) ? String(form.get("tipo")) : "nota";
  const { error } = await supabase
    .from("crm_notas")
    .insert({ empresa_id: perfil.empresa_id, contacto_id: id, tipo, texto: contenido, autor_id: perfil.id });
  if (error) throw new Error("No se pudo guardar la nota: " + error.message);
  // Si era el primer contacto, pasa solo a "contactado".
  if (tipo !== "nota") {
    await supabase.from("crm_contactos").update({ estado: "contactado" }).eq("id", id).eq("estado", "nuevo");
  }
  refrescar(id);
}

/** Lo da de alta como cliente de la empresa (con una piscina) y lo marca como cliente. */
export async function convertirEnCliente(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  const id = String(form.get("id"));
  const { data: c } = await supabase
    .from("crm_contactos")
    .select("nombre, organizacion, telefono, email, municipio, notas, cliente_id")
    .eq("id", id)
    .single();
  if (!c) throw new Error("No existe ese contacto.");
  if (c.cliente_id) redirect(`/jefe/clientes/${c.cliente_id}`);
  const nombre = c.organizacion || c.nombre;
  const { data: cliente, error } = await supabase
    .from("clientes")
    .insert({
      empresa_id: perfil.empresa_id,
      nombre,
      tipo: /comunidad/i.test(nombre) ? "comunidad" : /hotel/i.test(nombre) ? "hotel" : "particular",
      telefono: c.telefono,
      email: c.email,
      municipio: c.municipio,
      notas: c.organizacion ? `Contacto: ${c.nombre}` : null,
    })
    .select("id")
    .single();
  if (error) throw new Error("No se pudo crear el cliente: " + error.message);
  await supabase.from("piscinas").insert({ empresa_id: perfil.empresa_id, cliente_id: cliente.id, nombre: "Piscina" });
  await supabase
    .from("crm_contactos")
    .update({ cliente_id: cliente.id, estado: "cliente", actualizado_en: new Date().toISOString() })
    .eq("id", id);
  await supabase.from("crm_notas").insert({
    empresa_id: perfil.empresa_id,
    contacto_id: id,
    tipo: "estado",
    texto: "Dado de alta como cliente",
    autor_id: perfil.id,
  });
  refrescar(id);
  revalidatePath("/jefe/clientes");
  redirect(`/jefe/clientes/${cliente.id}/editar`);
}

export async function borrarContacto(form: FormData) {
  const { supabase } = await jefeActual();
  await supabase.from("crm_contactos").delete().eq("id", String(form.get("id")));
  refrescar();
  redirect("/jefe/crm");
}
