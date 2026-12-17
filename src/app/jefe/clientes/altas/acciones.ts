"use server";

// Bandeja de altas: gestión revisa lo que mandan los clientes por el enlace.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notasCliente, piscinaDeSolicitud, type SolicitudAlta } from "@/lib/altas";
import { jefeActual } from "@/lib/datos";

const RUTA = "/jefe/clientes/altas";
const faltaMigracion = (m: string) => /enlace_alta|solicitudes_alta|enlaces_alta|schema cache/.test(m);

/** Crea el enlace de alta (o uno nuevo que anula el anterior). */
export async function crearEnlaceAlta(form: FormData) {
  const { supabase } = await jefeActual();
  const { error } = await supabase.rpc("enlace_alta", {
    servicio_alta: "piscina",
    nuevo: form.get("nuevo") === "si",
  });
  if (error) {
    throw new Error(
      faltaMigracion(error.message) ? "Falta pegar la migración 0016 en Supabase." : "No se pudo crear el enlace: " + error.message
    );
  }
  revalidatePath(RUTA);
}

/** Desactiva el enlace: deja de admitir solicitudes. */
export async function desactivarEnlaceAlta(form: FormData) {
  const { supabase } = await jefeActual();
  await supabase.from("enlaces_alta").update({ activo: false }).eq("id", String(form.get("id")));
  revalidatePath(RUTA);
}

/**
 * Acepta una solicitud: crea el cliente y su piscina (o, si se elige un
 * cliente que ya existe, solo le añade la piscina) y abre su ficha.
 */
export async function aceptarAlta(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  const id = String(form.get("id"));
  const existente = String(form.get("cliente_existente") ?? "") || null;

  const { data: s, error } = await supabase
    .from("solicitudes_alta")
    .select("*")
    .eq("id", id)
    .eq("estado", "pendiente")
    .maybeSingle<SolicitudAlta>();
  if (error) throw new Error("No se pudo leer la solicitud: " + error.message);
  if (!s) redirect(RUTA); // ya revisada (p. ej. doble toque)

  if (existente) {
    // Solo clientes de la propia empresa (la RLS no deja ver los de otras).
    const { data: propio } = await supabase.from("clientes").select("id").eq("id", existente).maybeSingle();
    if (!propio) throw new Error("Ese cliente no existe.");
  }

  let clienteId = existente;
  if (!clienteId) {
    const { data: cliente, error: errorCliente } = await supabase
      .from("clientes")
      .insert({
        empresa_id: perfil.empresa_id,
        nombre: s.nombre,
        tipo: s.tipo,
        telefono: s.telefono,
        email: s.email,
        direccion: s.direccion,
        municipio: s.municipio,
        codigo_postal: s.codigo_postal,
        notas: notasCliente(s),
      })
      .select("id")
      .single();
    if (errorCliente) throw new Error("No se pudo crear el cliente: " + errorCliente.message);
    clienteId = cliente.id as string;
  }

  // Jardinería usará el mismo formulario; de momento solo se crean piscinas.
  if (s.servicio === "piscina") {
    const piscina = piscinaDeSolicitud(s);
    const { error: errorPiscina } = await supabase.from("piscinas").insert({
      empresa_id: perfil.empresa_id,
      cliente_id: clienteId,
      ...piscina,
      // Si se añade a un cliente que ya existía y la dirección es otra, va en la piscina.
      direccion: existente ? s.direccion : null,
      notas: existente ? [piscina.notas, notasCliente(s)].filter(Boolean).join("\n") || null : piscina.notas,
    });
    if (errorPiscina) throw new Error("Cliente creado, pero falló la piscina: " + errorPiscina.message);
  }

  await supabase
    .from("solicitudes_alta")
    .update({ estado: "aceptada", cliente_id: clienteId, revisada_por: perfil.id, revisada_en: new Date().toISOString() })
    .eq("id", id);

  revalidatePath(RUTA);
  revalidatePath("/jefe/clientes");
  revalidatePath("/clientes");
  redirect(`/jefe/clientes/${clienteId}`);
}

/** Descarta una solicitud (spam, repetida…). Se puede recuperar en Supabase. */
export async function descartarAlta(form: FormData) {
  const { supabase, perfil } = await jefeActual();
  await supabase
    .from("solicitudes_alta")
    .update({ estado: "descartada", revisada_por: perfil.id, revisada_en: new Date().toISOString() })
    .eq("id", String(form.get("id")))
    .eq("estado", "pendiente");
  revalidatePath(RUTA);
  revalidatePath("/jefe/clientes");
}
