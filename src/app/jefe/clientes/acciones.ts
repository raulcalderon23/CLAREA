"use server";

// Dar de alta y editar clientes y piscinas: solo en la app del jefe.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aNumero } from "@/lib/calidad-agua";
import { leerChecklistDeFormulario } from "@/lib/checklist";
import { leerSitio } from "@/lib/checklist-servidor";
import { jefeActual } from "@/lib/datos";
import { RIEGOS } from "@/lib/jardines";
import { tipoSitio } from "@/lib/servicios";

const texto = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

type Resultado = { error?: string } | undefined;

const datosCliente = (form: FormData) => ({
  nombre: texto(form, "nombre"),
  tipo: texto(form, "tipo") ?? "particular",
  email: texto(form, "email"),
  telefono: texto(form, "telefono"),
  direccion: texto(form, "direccion"),
  municipio: texto(form, "municipio"),
  codigo_postal: texto(form, "codigo_postal"),
  notas: texto(form, "notas"),
});

/**
 * Campos del sitio (piscina o jardín) del formulario. "completo" incluye los
 * de la edición. Los campos de jardín solo se mandan en jardines, así las
 * piscinas se siguen guardando aunque falte la migración 0013.
 */
const datosPiscina = (form: FormData, completo = false) => {
  const tipo = tipoSitio(texto(form, "servicio"));
  const extra = completo
    ? { direccion: texto(form, "piscina_direccion"), notas: texto(form, "piscina_notas") }
    : {};
  if (tipo === "jardin") {
    const riego = texto(form, "riego");
    const minutos = aNumero(texto(form, "minutos_previstos"));
    return {
      servicio: "jardin",
      nombre: texto(form, "piscina_nombre") ?? "Jardín",
      superficie_m2: aNumero(texto(form, "superficie_m2")),
      setos_m: aNumero(texto(form, "setos_m")),
      riego: riego && riego in RIEGOS ? riego : null,
      ...extra,
      ...(completo
        ? { minutos_previstos: minutos && minutos >= 5 && minutos <= 600 ? Math.round(minutos) : null }
        : {}),
    };
  }
  const base = {
    nombre: texto(form, "piscina_nombre") ?? "Piscina",
    uso: texto(form, "uso") ?? "privada",
    desinfeccion: texto(form, "desinfeccion") ?? "cloro",
    volumen_m3: aNumero(texto(form, "volumen_m3")),
  };
  if (!completo) return base;
  return { ...base, ...extra, cubierta: form.has("cubierta") };
};

/** Mensaje claro si se intenta guardar un jardín sin la migración 0013. */
const errorSitio = (mensaje: string) =>
  /servicio|superficie_m2|setos_m|riego|minutos_previstos/.test(mensaje) ? "Faltan migraciones de jardinería (0013 a 0015) en Supabase." : mensaje;

/** Crea un cliente y, a la vez, su primera piscina. */
export async function crearCliente(_: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await jefeActual();
  const datos = datosCliente(form);
  if (!datos.nombre) return { error: "El nombre es obligatorio." };

  const { data: cliente, error } = await supabase
    .from("clientes")
    .insert({ empresa_id: perfil.empresa_id, ...datos })
    .select("id")
    .single();
  if (error) return { error: "No se pudo guardar el cliente: " + error.message };

  const { error: errorPiscina } = await supabase
    .from("piscinas")
    .insert({ empresa_id: perfil.empresa_id, cliente_id: cliente.id, ...datosPiscina(form) });
  if (errorPiscina) return { error: "Cliente creado, pero falló la piscina o jardín: " + errorSitio(errorPiscina.message) };

  revalidatePath("/clientes");
  revalidatePath("/jefe/clientes");
  redirect(`/jefe/clientes/${cliente.id}`);
}

export async function editarCliente(id: string, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase } = await jefeActual();
  const datos = datosCliente(form);
  if (!datos.nombre) return { error: "El nombre es obligatorio." };
  const { error } = await supabase.from("clientes").update(datos).eq("id", id);
  if (error) return { error: "No se pudo guardar: " + error.message };
  revalidatePath("/clientes");
  revalidatePath("/jefe/clientes");
  redirect(`/jefe/clientes/${id}`);
}

export async function crearPiscina(clienteId: string, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await jefeActual();
  const { error } = await supabase
    .from("piscinas")
    .insert({ empresa_id: perfil.empresa_id, cliente_id: clienteId, ...datosPiscina(form, true) });
  if (error) return { error: "No se pudo guardar: " + errorSitio(error.message) };
  revalidatePath("/clientes");
  revalidatePath("/jefe/clientes");
  redirect(`/jefe/clientes/${clienteId}`);
}

export async function editarPiscina(
  id: string,
  clienteId: string,
  _: Resultado,
  form: FormData
): Promise<Resultado> {
  const { supabase } = await jefeActual();
  const { error } = await supabase.from("piscinas").update(datosPiscina(form, true)).eq("id", id);
  if (error) return { error: "No se pudo guardar: " + errorSitio(error.message) };
  revalidatePath("/clientes");
  revalidatePath("/jefe/clientes");
  redirect(`/jefe/clientes/${clienteId}`);
}

/** Guarda la checklist de tareas de una piscina (qué se pide y qué es obligatorio). */
export async function guardarChecklist(
  id: string,
  clienteId: string,
  _: Resultado,
  form: FormData
): Promise<Resultado> {
  const { supabase } = await jefeActual();
  const { tipo } = await leerSitio(supabase, id);
  const leida = leerChecklistDeFormulario(form, tipo);
  if (!leida.ok) return { error: leida.error };
  const { error } = await supabase.from("piscinas").update({ checklist: leida.checklist }).eq("id", id);
  if (error) {
    return {
      error: /checklist/.test(error.message)
        ? "Falta aplicar la migración 0011 en Supabase."
        : "No se pudo guardar la checklist: " + error.message,
    };
  }
  revalidatePath(`/jefe/clientes/${clienteId}/piscinas/${id}`);
  revalidatePath("/visitas", "layout");
  return { error: undefined };
}

/** Programa una visita para un día y un técnico. */
