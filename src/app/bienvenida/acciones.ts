"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { crearClienteServidor } from "@/lib/supabase/server";
import { COOKIE_INVITACION } from "@/lib/equipo";
import { SERVICIOS_EMPRESA } from "@/lib/servicios";

export async function crearEmpresa(_: { error?: string } | undefined, form: FormData) {
  const empresa = String(form.get("empresa") ?? "").trim();
  const nombre = String(form.get("nombre") ?? "").trim();
  if (!empresa || !nombre) return { error: "Rellena los dos campos." };
  const servicios = SERVICIOS_EMPRESA.filter((s) => form.getAll("servicios").includes(s));
  if (servicios.length === 0) return { error: "Elige piscinas, jardinería o las dos." };

  const supabase = await crearClienteServidor();
  const { data: empresaId, error } = await supabase.rpc("crear_empresa", { nombre_empresa: empresa, nombre_usuario: nombre });
  if (error?.message.includes("ya pertenece a una empresa")) redirect("/");
  if (error) return { error: error.message };
  // Por defecto la empresa hace piscinas. Si falla (falta la migración 0013),
  // se puede cambiar luego en Ajustes.
  if (servicios.join() !== "piscinas") {
    await supabase.from("empresas").update({ servicios }).eq("id", empresaId);
  }
  redirect("/");
}

export async function unirseEquipo(_: { error?: string } | undefined, form: FormData) {
  const codigo = String(form.get("codigo") ?? "").trim();
  const nombre = String(form.get("nombre") ?? "").trim();
  if (!codigo || !nombre) return { error: "Rellena los dos campos." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("unirse_empresa", { codigo_invitacion: codigo, nombre_usuario: nombre });
  if (error?.message.includes("ya pertenece a una empresa")) redirect("/");
  if (error?.message.includes("no válido")) return { error: "Ese código no vale o ha caducado. Pide otro a tu empresa." };
  if (error) return { error: error.message };
  (await cookies()).delete(COOKIE_INVITACION);
  redirect("/programa/hoy");
}
