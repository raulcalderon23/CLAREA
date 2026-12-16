"use client";

import { guardarCierre } from "@/app/(app)/visitas/[id]/acciones";
import { enviarIncidencia } from "@/lib/enviar-incidencia";
import { anotarFallo, esErrorDeRed, leerCola, quitarDeCola } from "@/lib/cola-local";
import { crearClienteNavegador } from "@/lib/supabase/client";

let enMarcha: Promise<void> | null = null;

/** Envía todo lo que quedó guardado en el móvil. Si no hay red, para y espera. */
export function sincronizar() {
  enMarcha ??= enviarTodo().finally(() => (enMarcha = null));
  return enMarcha;
}

async function enviarTodo() {
  if (!navigator.onLine) return;
  const cola = await leerCola();
  // Primero las fotos, luego los cierres de visita.
  cola.sort(([a], [b]) => (a.startsWith("foto") === b.startsWith("foto") ? 0 : a.startsWith("foto") ? -1 : 1));
  const supabase = crearClienteNavegador();

  for (const [clave, el] of cola) {
    try {
      if (el.tipo === "foto") {
        const ruta = `${el.empresaId}/${el.visitaId}/${el.id}.jpg`;
        const { error: e1 } = await supabase.storage.from("fotos").upload(ruta, el.blob, { contentType: "image/jpeg" });
        // Si ya estaba subida (un intento anterior a medias), seguimos.
        if (e1 && !/exists|duplicate/i.test(e1.message)) throw e1;
        const { error: e2 } = await supabase
          .from("fotos_visita")
          .insert({
            id: el.id,
            empresa_id: el.empresaId,
            visita_id: el.visitaId,
            ruta,
            ...(el.momento ? { momento: el.momento } : {}),
          });
        if (e2 && e2.code !== "23505") throw e2;
      } else if (el.tipo === "incidencia") {
        const r = await enviarIncidencia(supabase, el.incidencia, el.foto);
        if (r.error) {
          await anotarFallo(clave, el, r.error);
          continue;
        }
      } else {
        const r = await guardarCierre(el.cierre);
        if (r.error) {
          await anotarFallo(clave, el, r.error);
          continue;
        }
      }
      await quitarDeCola(clave);
    } catch (e) {
      if (esErrorDeRed(e)) return; // sin cobertura: ya lo intentaremos
      await anotarFallo(clave, el, e instanceof Error ? e.message : String(e));
    }
  }
}
