/** Distancias y orden de la ruta por cercanía (sin servicios de pago). */

export type Punto = { lat: number; lng: number };

/** Distancia en línea recta en km (fórmula del haversine). */
export function distanciaKm(a: Punto, b: Punto) {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function largoRuta(origen: Punto | null, ruta: Punto[]) {
  let total = origen && ruta.length ? distanciaKm(origen, ruta[0]) : 0;
  for (let i = 1; i < ruta.length; i++) total += distanciaKm(ruta[i - 1], ruta[i]);
  return total;
}

/**
 * Ordena las paradas para hacer menos kilómetros: empieza por la más
 * cercana al origen (o a la primera), va siempre a la más cercana y luego
 * mejora el resultado deshaciendo cruces (2-opt). Para 5-20 paradas es
 * instantáneo y queda muy cerca del óptimo.
 */
export function ordenarPorCercania<T extends Punto>(paradas: T[], origen: Punto | null): T[] {
  if (paradas.length < 2) return [...paradas];
  const pendientes = [...paradas];
  const ruta: T[] = [];
  let actual: Punto | null = origen;
  while (pendientes.length) {
    let mejor = 0;
    if (actual) {
      let dMejor = Infinity;
      pendientes.forEach((p, i) => {
        const d = distanciaKm(actual!, p);
        if (d < dMejor) [dMejor, mejor] = [d, i];
      });
    }
    const [siguiente] = pendientes.splice(mejor, 1);
    ruta.push(siguiente);
    actual = siguiente;
  }

  let mejora = true;
  while (mejora) {
    mejora = false;
    for (let i = 0; i < ruta.length - 1; i++) {
      for (let j = i + 1; j < ruta.length; j++) {
        const prueba = [...ruta.slice(0, i), ...ruta.slice(i, j + 1).reverse(), ...ruta.slice(j + 1)];
        if (largoRuta(origen, prueba) + 1e-9 < largoRuta(origen, ruta)) {
          ruta.splice(0, ruta.length, ...prueba);
          mejora = true;
        }
      }
    }
  }
  return ruta;
}

export function esPunto(lat: unknown, lng: unknown): boolean {
  const a = Number(lat);
  const b = Number(lng);
  return lat !== "" && lng !== "" && lat != null && lng != null &&
    Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180;
}

/**
 * Busca las coordenadas de una dirección en OpenStreetMap (Nominatim).
 * Gratis y sin clave; sus normas piden máximo 1 consulta por segundo,
 * identificar la app y guardar los resultados (lo hacemos en la base de datos).
 */
export async function buscarCoordenadas(direccion: string): Promise<Punto | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", direccion);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "es");
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": "Clarea/0.1 (app de mantenimiento de piscinas)", "Accept-Language": "es" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!r.ok) return null;
    const datos = (await r.json()) as { lat: string; lon: string }[];
    if (!datos[0]) return null;
    return { lat: Number(datos[0].lat), lng: Number(datos[0].lon) };
  } catch {
    return null;
  }
}

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
