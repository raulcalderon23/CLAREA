import { distanciaKm, type Punto } from "./geo";

/** Un técnico con el trabajo que ya tiene (para no cargarlo de más). */
export type TecnicoReparto = { id: string; carga: number; puntos: Punto[] };

/** Algo que repartir: una visita o una visita fija (peso = visitas por semana). */
export type TareaReparto = { id: string; punto: Punto | null; peso: number; habitual?: string | null };

/** Ventaja en km que se le da al técnico que ya suele ir a esa piscina. */
const VENTAJA_HABITUAL_KM = 5;
/** Cuánto "cuesta" en km ir cargado como la media (empuja a equilibrar). */
const KM_POR_CARGA_MEDIA = 4;

function centro(puntos: Punto[]): Punto | null {
  if (!puntos.length) return null;
  return {
    lat: puntos.reduce((s, p) => s + p.lat, 0) / puntos.length,
    lng: puntos.reduce((s, p) => s + p.lng, 0) / puntos.length,
  };
}

/**
 * Reparte tareas entre técnicos por zonas y sin pasarse de carga.
 * Cada técnico tiene un "centro" (donde ya trabaja). Cada tarea va al técnico
 * cuyo centro está más cerca, salvo que ya vaya muy cargado; el que ya conoce
 * la piscina tiene ventaja. Se repite unas vueltas recolocando los centros
 * (como un k-means con tope de carga). Gratis, sin servicios externos.
 * Devuelve tarea → técnico.
 */
export function repartir(tecnicos: TecnicoReparto[], tareas: TareaReparto[]): Map<string, string> {
  const resultado = new Map<string, string>();
  if (!tecnicos.length || !tareas.length) return resultado;

  const total = tecnicos.reduce((s, t) => s + t.carga, 0) + tareas.reduce((s, t) => s + t.peso, 0);
  const media = total / tecnicos.length || 1;
  const pesoMax = Math.max(...tareas.map((t) => t.peso));
  const tope = media * 1.15 + pesoMax;

  const conSitio = tareas.filter((t) => t.punto);
  const sinSitio = tareas.filter((t) => !t.punto);

  // Centros de partida: donde ya trabaja cada uno; si no, puntos lejanos entre sí.
  const centros = new Map<string, Punto | null>(tecnicos.map((t) => [t.id, centro(t.puntos)]));
  for (const t of tecnicos) {
    if (centros.get(t.id) || !conSitio.length) continue;
    const ocupados = [...centros.values()].filter(Boolean) as Punto[];
    const referencia = ocupados.length ? null : centro(conSitio.map((x) => x.punto!));
    let mejor = conSitio[0].punto!;
    let dMejor = -1;
    for (const x of conSitio) {
      const d = ocupados.length
        ? Math.min(...ocupados.map((o) => distanciaKm(o, x.punto!)))
        : distanciaKm(referencia!, x.punto!);
      if (d > dMejor) [dMejor, mejor] = [d, x.punto!];
    }
    centros.set(t.id, mejor);
  }

  for (let vuelta = 0; vuelta < 8; vuelta++) {
    const carga = new Map(tecnicos.map((t) => [t.id, t.carga]));
    const asignados = new Map<string, Punto[]>(tecnicos.map((t) => [t.id, []]));
    const coste = (tarea: TareaReparto, id: string) => {
      const c = centros.get(id);
      const km = c && tarea.punto ? distanciaKm(c, tarea.punto) : 0;
      return km + (KM_POR_CARGA_MEDIA * carga.get(id)!) / media - (tarea.habitual === id ? VENTAJA_HABITUAL_KM : 0);
    };
    const elegir = (tarea: TareaReparto) => {
      const caben = tecnicos.filter((t) => carga.get(t.id)! + tarea.peso <= tope);
      const opciones = caben.length ? caben : tecnicos;
      return opciones.reduce((a, b) => (coste(tarea, b.id) < coste(tarea, a.id) ? b : a)).id;
    };

    // Primero las tareas a las que más les "duele" no ir con su técnico más cercano.
    const duda = (tarea: TareaReparto) => {
      const ds = tecnicos.map((t) => coste(tarea, t.id)).sort((a, b) => a - b);
      return (ds[1] ?? ds[0]) - ds[0];
    };
    const orden = [...conSitio].sort((a, b) => duda(b) - duda(a) || a.id.localeCompare(b.id));
    for (const tarea of [...orden, ...sinSitio]) {
      const id = elegir(tarea);
      resultado.set(tarea.id, id);
      carga.set(id, carga.get(id)! + tarea.peso);
      if (tarea.punto) asignados.get(id)!.push(tarea.punto);
    }

    let cambio = false;
    for (const t of tecnicos) {
      const nuevo = centro([...t.puntos, ...asignados.get(t.id)!]);
      const viejo = centros.get(t.id);
      if (nuevo && (!viejo || distanciaKm(nuevo, viejo) > 0.05)) {
        centros.set(t.id, nuevo);
        cambio = true;
      }
    }
    if (!cambio) break;
  }
  return resultado;
}
