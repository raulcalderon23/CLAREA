"use server";

import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoSolicitud = { ok?: boolean; error?: string } | undefined;

const campo = (f: FormData, k: string, max = 200) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
};

/** Guarda una solicitud de piloto (se lee en Supabase → solicitudes_piloto). */
export async function pedirPiloto(_: EstadoSolicitud, form: FormData): Promise<EstadoSolicitud> {
  // Campo trampa: las personas no lo ven; los robots lo rellenan.
  if (String(form.get("web") ?? "") !== "") return { ok: true };
  const nombre = campo(form, "nombre");
  const contacto = campo(form, "contacto");
  if (!nombre || !contacto) return { error: "Pon tu nombre y un teléfono o email." };
  if (!form.has("acepto")) return { error: "Tienes que aceptar la política de privacidad." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("solicitudes_piloto").insert({
    nombre,
    contacto,
    empresa: campo(form, "empresa"),
    municipio: campo(form, "municipio"),
    piscinas: campo(form, "piscinas", 50),
    mensaje: campo(form, "mensaje", 2000),
  });
  if (error) return { error: "No se pudo enviar. Prueba otra vez en un rato." };
  return { ok: true };
}
