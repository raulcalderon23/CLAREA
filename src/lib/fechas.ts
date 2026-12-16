/** Ayudas para fechas en formato AAAA-MM-DD (sin horas, sin zonas). */

const aDate = (f: string) => new Date(f + "T00:00:00Z");
const aTexto = (d: Date) => d.toISOString().slice(0, 10);

export function esFechaValida(f: string | undefined | null): f is string {
  return !!f && /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(aDate(f).getTime());
}

export function sumarDias(f: string, dias: number) {
  const d = aDate(f);
  d.setUTCDate(d.getUTCDate() + dias);
  return aTexto(d);
}

/** Lunes de la semana de esa fecha. */
export function lunesDe(f: string) {
  const diaSemana = (aDate(f).getUTCDay() + 6) % 7; // 0 = lunes
  return sumarDias(f, -diaSemana);
}

/** "lunes 15", "15 dic", etc. */
export function formatear(f: string, opciones: Intl.DateTimeFormatOptions) {
  return aDate(f).toLocaleDateString("es-ES", { timeZone: "UTC", ...opciones });
}

/** "09:30" o "9:30" (también acepta segundos, como devuelve la base de datos). */
export function esHoraValida(h: string | undefined | null): h is string {
  return !!h && /^([01]?\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(h);
}

/** "09:30:00" → "09:30". */
export function horaCorta(h: string | null | undefined) {
  return h ? h.slice(0, 5) : null;
}

/** Siguiente día de lunes a sábado (la lluvia del sábado pasa al lunes). */
export function siguienteLaborable(f: string) {
  let d = sumarDias(f, 1);
  while (aDate(d).getUTCDay() === 0) d = sumarDias(d, 1);
  return d;
}

/** Minutos entre dos horas ISO, o null. */
export function minutosEntre(inicio: string | null | undefined, fin: string | null | undefined) {
  if (!inicio || !fin) return null;
  const m = Math.round((new Date(fin).getTime() - new Date(inicio).getTime()) / 60000);
  return m >= 0 && m < 24 * 60 ? m : null;
}

export const duracionTexto = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`);
