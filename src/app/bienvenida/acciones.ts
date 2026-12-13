"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export async function crearEmpresa(_: { error?: string } | undefined, form: FormData) {
  const empresa = String(form.get("empresa") ?? "").trim();
  const nombre = String(form.get("nombre") ?? "").trim();
  if (!empresa || !nombre) return { error: "Rellena los dos campos." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("crear_empresa", { nombre_empresa: empresa, nombre_usuario: nombre });
  if (error?.message.includes("ya pertenece a una empresa")) redirect("/programa/hoy");
  if (error) return { error: error.message };
  redirect("/programa/hoy");
}
