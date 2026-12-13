"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { aNumero } from "@/lib/calidad-agua";
import { esFechaValida, esHoraValida } from "@/lib/fechas";
import { esFrecuencia, generarVisitas } from "@/lib/planes";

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

/** Campos de piscina del formulario. "completo" incluye los de la edición. */
const datosPiscina = (form: FormData, completo = false) => {
  const volumen = aNumero(texto(form, "volumen_m3"));
  const base = {
    nombre: texto(form, "piscina_nombre") ?? "Piscina",
    uso: texto(form, "uso") ?? "privada",
    desinfeccion: texto(form, "desinfeccion") ?? "cloro",
    volumen_m3: volumen,
  };
  if (!completo) return base;
  return {
    ...base,
    direccion: texto(form, "piscina_direccion"),
    cubierta: form.has("cubierta"),
    notas: texto(form, "piscina_notas"),
  };
};

/** Crea un cliente y, a la vez, su primera piscina. */
export async function crearCliente(_: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await usuarioActual();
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
  if (errorPiscina) return { error: "Cliente creado, pero falló la piscina: " + errorPiscina.message };

  revalidatePath("/clientes");
  redirect(`/clientes/${cliente.id}`);
}

export async function editarCliente(id: string, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase } = await usuarioActual();
  const datos = datosCliente(form);
  if (!datos.nombre) return { error: "El nombre es obligatorio." };
  const { error } = await supabase.from("clientes").update(datos).eq("id", id);
  if (error) return { error: "No se pudo guardar: " + error.message };
  revalidatePath("/clientes");
  redirect(`/clientes/${id}`);
}

export async function crearPiscina(clienteId: string, _: Resultado, form: FormData): Promise<Resultado> {
  const { supabase, perfil } = await usuarioActual();
  const { error } = await supabase
    .from("piscinas")
    .insert({ empresa_id: perfil.empresa_id, cliente_id: clienteId, ...datosPiscina(form, true) });
  if (error) return { error: "No se pudo guardar la piscina: " + error.message };
  revalidatePath("/clientes");
  redirect(`/clientes/${clienteId}`);
}

export async function editarPiscina(
  id: string,
  clienteId: string,
  _: Resultado,
  form: FormData
): Promise<Resultado> {
  const { supabase } = await usuarioActual();
  const { error } = await supabase.from("piscinas").update(datosPiscina(form, true)).eq("id", id);
  if (error) return { error: "No se pudo guardar la piscina: " + error.message };
  revalidatePath("/clientes");
  redirect(`/clientes/${clienteId}`);
}

/** Programa una visita para un día y un técnico. */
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
  revalidatePath(`/clientes/${form.get("cliente_id")}`, "layout");
}
