/** Lo común a cualquier pantalla que liste visitas. */

export type EstadoVisita = "pendiente" | "hecha" | "no_realizada";

export type VisitaLista = {
  id: string;
  fecha: string;
  hora: string | null;
  orden: number;
  estado: EstadoVisita;
  notas: string | null;
  fin: string | null;
  tecnico: { nombre: string } | null;
  piscinas: {
    nombre: string;
    direccion: string | null;
    clientes: { nombre: string; direccion: string | null; municipio: string | null } | null;
  } | null;
};

/** Columnas para la consulta de Supabase que devuelve VisitaLista. */
export const COLUMNAS_VISITA_LISTA =
  "id, fecha, hora, orden, estado, notas, fin, tecnico:perfiles(nombre), piscinas(nombre, direccion, clientes(nombre, direccion, municipio))";

export const ESTADOS: Record<EstadoVisita, { texto: string; clase: string }> = {
  pendiente: { texto: "Pendiente", clase: "bg-amber-100 text-amber-800" },
  hecha: { texto: "Hecha", clase: "bg-emerald-100 text-emerald-800" },
  no_realizada: { texto: "No realizada", clase: "bg-red-100 text-red-800" },
};

/** Dirección de una visita: la de la piscina o, si no tiene, la del cliente. */
export function direccionVisita(v: Pick<VisitaLista, "piscinas">) {
  const c = v.piscinas?.clientes;
  return v.piscinas?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
}

/** Enlace para que el móvil abra la navegación (Google Maps o la app que tenga). */
export const enlaceComoLlegar = (direccion: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(direccion)}`;
