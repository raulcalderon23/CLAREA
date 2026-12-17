"use server";

import { leerFormularioAlta } from "@/lib/altas";
import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoAlta = { ok?: boolean; error?: string } | undefined;

/** El cliente (sin cuenta) manda sus datos. Llegan a gestión para revisarlos. */
export async function enviarAlta(codigo: string, _: EstadoAlta, form: FormData): Promise<EstadoAlta> {
  // Campo trampa: las personas no lo ven; los robots lo rellenan.
  if (String(form.get("web") ?? "") !== "") return { ok: true };
  const datos = leerFormularioAlta(form);
  if (!datos.nombre) return { error: "Pon tu nombre o el de la comunidad." };
  if (!datos.telefono && !datos.email) return { error: "Pon un teléfono o un email para poder contactarte." };
  if (!datos.direccion) return { error: "Pon la dirección de la piscina." };
  if (!form.has("acepto")) return { error: "Tienes que aceptar el uso de tus datos para poder enviarlo." };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("enviar_alta", { codigo_enlace: codigo, datos });
  if (error) {
    if (/Enlace no válido/.test(error.message)) return { error: "Este enlace ya no funciona. Pide uno nuevo a tu empresa de mantenimiento." };
    if (/Demasiadas|demasiadas/.test(error.message)) return { error: "Ahora mismo no se puede enviar. Prueba otra vez en un rato." };
    return { error: "No se pudo enviar. Prueba otra vez en un rato." };
  }
  return { ok: true };
}
