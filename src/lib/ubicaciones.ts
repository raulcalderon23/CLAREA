import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarCoordenadas, esperar, esPunto, type Punto } from "./geo";

/** Lo que hace falta de una piscina para saber dónde está. */
export type PiscinaUbicable = {
  id: string;
  direccion: string | null;
  latitud: number | null;
  longitud: number | null;
  geo_direccion: string | null;
  clientes: { direccion: string | null; municipio: string | null } | null;
};

/** Columnas para pedir con `.select(...)` dentro de `piscinas(...)`. */
export const COLUMNAS_UBICACION = "id, direccion, latitud, longitud, geo_direccion, clientes(direccion, municipio)";

/**
 * Coordenadas de cada piscina. Usa las guardadas si la dirección no cambió
 * y busca en OpenStreetMap las que faltan (como mucho `maxBusquedas`, a 1 por
 * segundo), guardándolas para la próxima vez.
 */
export async function coordenadasPiscinas(
  supabase: SupabaseClient,
  piscinas: (PiscinaUbicable | null)[],
  maxBusquedas = 8,
): Promise<Map<string, Punto>> {
  const coordenadas = new Map<string, Punto>();
  const vistas = new Set<string>();
  let busquedas = 0;
  for (const p of piscinas) {
    if (!p || vistas.has(p.id)) continue;
    vistas.add(p.id);
    const direccion =
      p.direccion?.trim() || [p.clientes?.direccion, p.clientes?.municipio].filter(Boolean).join(", ");
    const guardadas = esPunto(p.latitud, p.longitud);
    // Si no hay dirección pero sí coordenadas (guardadas con el GPS), valen.
    if (guardadas && (p.geo_direccion === direccion || p.geo_direccion === "gps")) {
      coordenadas.set(p.id, { lat: p.latitud!, lng: p.longitud! });
      continue;
    }
    if (!direccion || busquedas >= maxBusquedas) continue;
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
  return coordenadas;
}
