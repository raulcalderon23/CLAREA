"use server";

import { revalidatePath } from "next/cache";
import { usuarioActual } from "@/lib/datos";
import { esFechaValida } from "@/lib/fechas";
import { buscarCoordenadas, esperar, esPunto, ordenarPorCercania, type Punto } from "@/lib/geo";

/**
 * Sube o baja una visita en la ruta del día. Solo se mueve entre visitas
 * con la misma hora (las que tienen hora van por orden de hora).
 */
export async function moverVisita(form: FormData) {
  const { supabase, perfil } = await usuarioActual();
  const id = String(form.get("id"));
  const fecha = String(form.get("fecha"));
  const sube = form.get("direccion") === "arriba";
  if (!esFechaValida(fecha)) return;

  const { data: visitas, error } = await supabase
    .from("visitas")
    .select("id, hora, orden")
    .eq("fecha", fecha)
    .eq("tecnico_id", perfil.id)
    .order("hora", { nullsFirst: false })
    .order("orden")
    .order("creado_en");
  if (error || !visitas) throw new Error("No se pudo cambiar el orden: " + error?.message);

  const i = visitas.findIndex((v) => v.id === id);
  const j = sube ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= visitas.length || visitas[i].hora !== visitas[j].hora) return;
  [visitas[i], visitas[j]] = [visitas[j], visitas[i]];

  // Se renumera todo el día (1, 2, 3…) para que el orden quede claro.
  const cambios = visitas
    .map((v, n) => ({ id: v.id, orden: n + 1, antes: v.orden }))
    .filter((v) => v.orden !== v.antes);
  const resultados = await Promise.all(
    cambios.map((v) => supabase.from("visitas").update({ orden: v.orden }).eq("id", v.id)),
  );
  const fallo = resultados.find((r) => r.error);
  if (fallo) throw new Error("No se pudo cambiar el orden: " + fallo.error?.message);

  revalidatePath("/programa", "layout");
}

type VisitaRuta = {
  id: string;
  hora: string | null;
  estado: string;
  piscinas: {
    id: string;
    direccion: string | null;
    latitud: number | null;
    longitud: number | null;
    geo_direccion: string | null;
    clientes: { direccion: string | null; municipio: string | null } | null;
  } | null;
};

/** Máximo de direcciones nuevas que se buscan cada vez (1 por segundo). */
const MAX_BUSQUEDAS = 8;

/**
 * Ordena por cercanía las visitas pendientes del día de un técnico que no
 * tienen hora. Lo usa el jefe (app del jefe/autónomo). Empieza desde el
 * origen dado o desde la última visita hecha. Las visitas con hora no se mueven.
 */
export async function ordenarRuta(
  fecha: string,
  origen: Punto | null,
  tecnicoId?: string,
): Promise<{ ok: boolean; mensaje: string }> {
  const { supabase, perfil } = await usuarioActual();
  if (!esFechaValida(fecha)) return { ok: false, mensaje: "Fecha no válida." };
  if (perfil.rol !== "admin") return { ok: false, mensaje: "Solo el jefe puede optimizar rutas." };
  const tecnico = tecnicoId || perfil.id;

  const { data, error } = await supabase
    .from("visitas")
    .select(
      "id, hora, estado, piscinas(id, direccion, latitud, longitud, geo_direccion, clientes(direccion, municipio))",
    )
    .eq("fecha", fecha)
    .eq("tecnico_id", tecnico)
    .order("hora", { nullsFirst: false })
    .order("orden")
    .order("creado_en")
    .returns<VisitaRuta[]>();
  if (error || !data) {
    return { ok: false, mensaje: "No se pudo leer la ruta. ¿Falta la migración 0006? " + (error?.message ?? "") };
  }

  // 1. Coordenadas de cada piscina (se buscan solo las que faltan o cambiaron).
  const coordenadas = new Map<string, Punto>();
  let busquedas = 0;
  for (const v of data) {
    const p = v.piscinas;
    if (!p || coordenadas.has(p.id)) continue;
    const direccion =
      p.direccion?.trim() || [p.clientes?.direccion, p.clientes?.municipio].filter(Boolean).join(", ");
    const guardadas = esPunto(p.latitud, p.longitud);
    // Si no hay dirección pero sí coordenadas (guardadas con el GPS), valen.
    if (guardadas && (p.geo_direccion === direccion || p.geo_direccion === "gps")) {
      coordenadas.set(p.id, { lat: p.latitud!, lng: p.longitud! });
      continue;
    }
    if (!direccion || busquedas >= MAX_BUSQUEDAS) continue;
    if (busquedas > 0) await esperar(1100);
    busquedas++;
    const punto = await buscarCoordenadas(direccion);
    if (!punto) continue;
    coordenadas.set(p.id, punto);
    await supabase
      .from("piscinas")
      .update({ latitud: punto.lat, longitud: punto.lng, geo_direccion: direccion })
      .eq("id", p.id);
  }

  // 2. Nuevo orden: primero las que tienen hora (como estaban), luego las
  //    ya terminadas, luego las pendientes por cercanía y al final las que
  //    no tienen ubicación.
  const conHora = data.filter((v) => v.hora);
  const sinHora = data.filter((v) => !v.hora);
  const terminadas = sinHora.filter((v) => v.estado !== "pendiente");
  const pendientes = sinHora.filter((v) => v.estado === "pendiente");
  const conSitio = pendientes
    .filter((v) => v.piscinas && coordenadas.has(v.piscinas.id))
    .map((v) => ({ ...coordenadas.get(v.piscinas!.id)!, visita: v }));
  const sinSitio = pendientes.filter((v) => !v.piscinas || !coordenadas.has(v.piscinas.id));

  const ultimaHecha = [...terminadas].reverse().find((v) => v.piscinas && coordenadas.has(v.piscinas.id));
  const desde = origen ?? (ultimaHecha ? coordenadas.get(ultimaHecha.piscinas!.id)! : null);
  const ordenadas = ordenarPorCercania(conSitio, desde).map((p) => p.visita);

  const nuevo = [...conHora, ...terminadas, ...ordenadas, ...sinSitio];
  const resultados = await Promise.all(
    nuevo.map((v, n) => supabase.from("visitas").update({ orden: n + 1 }).eq("id", v.id)),
  );
  const fallo = resultados.find((r) => r.error);
  if (fallo) return { ok: false, mensaje: "No se pudo guardar el orden: " + fallo.error?.message };

  revalidatePath("/programa", "layout");
  revalidatePath("/jefe", "layout");
  if (pendientes.length === 0) return { ok: true, mensaje: "No hay visitas pendientes sin hora que ordenar." };
  const partes = [`Ruta ordenada: ${ordenadas.length} ${ordenadas.length === 1 ? "parada" : "paradas"}.`];
  if (sinSitio.length) {
    partes.push(
      `${sinSitio.length} sin ubicación (van al final). Revisa su dirección o, estando allí, pulsa "📍 Guardar ubicación" en la visita.`,
    );
  }
  if (conHora.length) partes.push("Las visitas con hora se quedan a su hora.");
  return { ok: true, mensaje: partes.join(" ") };
}

/** Guarda la ubicación de la piscina con el GPS del móvil (estando allí). */
export async function guardarUbicacionPiscina(piscinaId: string, punto: Punto) {
  const { supabase } = await usuarioActual();
  if (!esPunto(punto?.lat, punto?.lng)) return { ok: false, mensaje: "Ubicación no válida." };
  const { error } = await supabase
    .from("piscinas")
    .update({ latitud: punto.lat, longitud: punto.lng, geo_direccion: "gps" })
    .eq("id", piscinaId);
  if (error) return { ok: false, mensaje: "No se pudo guardar: " + error.message };
  return { ok: true, mensaje: "Ubicación guardada." };
}
