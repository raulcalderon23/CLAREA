"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { esFechaValida } from "@/lib/fechas";

const texto = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  return v === "" ? null : v;
};

/** Crea un cliente y, a la vez, su primera piscina. */
export async function crearCliente(_: { error?: string } | undefined, form: FormData) {
  const { supabase, perfil } = await usuarioActual();
  const nombre = texto(form, "nombre");
  if (!nombre) return { error: "El nombre es obligatorio." };

  const { data: cliente, error } = await supabase
    .from("clientes")
    .insert({
      empresa_id: perfil.empresa_id,
      nombre,
      tipo: texto(form, "tipo") ?? "particular",
      email: texto(form, "email"),
      telefono: texto(form, "telefono"),
      direccion: texto(form, "direccion"),
      municipio: texto(form, "municipio"),
      codigo_postal: texto(form, "codigo_postal"),
      notas: texto(form, "notas"),
    })
    .select("id")
    .single();
  if (error) return { error: "No se pudo guardar el cliente: " + error.message };

  const volumen = texto(form, "volumen_m3");
  const { error: errorPiscina } = await supabase.from("piscinas").insert({
    empresa_id: perfil.empresa_id,
    cliente_id: cliente.id,
    nombre: texto(form, "piscina_nombre") ?? "Piscina",
    uso: texto(form, "uso") ?? "privada",
    desinfeccion: texto(form, "desinfeccion") ?? "cloro",
    volumen_m3: volumen ? Number(volumen.replace(",", ".")) : null,
  });
  if (errorPiscina) return { error: "Cliente creado, pero falló la piscina: " + errorPiscina.message };

  revalidatePath("/clientes");
  redirect(`/clientes/${cliente.id}`);
}

/** Programa una visita para un día y un técnico. */
export async function programarVisita(form: FormData) {
  const { supabase, perfil } = await usuarioActual();
  const piscinaId = String(form.get("piscina_id"));
  const fechaPedida = String(form.get("fecha") ?? "");
  const fecha = esFechaValida(fechaPedida) ? fechaPedida : hoyEnEspana();
  // Solo el jefe puede asignar visitas a otros técnicos.
  const tecnicoPedido = String(form.get("tecnico_id") ?? "");
  const tecnicoId = perfil.rol === "admin" && tecnicoPedido ? tecnicoPedido : perfil.id;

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
    orden: (count ?? 0) + 1,
  });
  revalidatePath("/hoy");
  revalidatePath("/semana");
  redirect(`/semana?desde=${fecha}`);
}
