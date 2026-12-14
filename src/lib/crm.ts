/** Estados del CRM, en el orden del embudo. */
export const ESTADOS_CRM = {
  nuevo: { texto: "Nuevo", clase: "bg-sky-100 text-sky-800" },
  contactado: { texto: "Contactado", clase: "bg-amber-100 text-amber-800" },
  en_prueba: { texto: "En prueba", clase: "bg-violet-100 text-violet-800" },
  cliente: { texto: "Cliente", clase: "bg-emerald-100 text-emerald-800" },
  perdido: { texto: "Perdido", clase: "bg-slate-200 text-slate-600" },
} as const;
export type EstadoCrm = keyof typeof ESTADOS_CRM;
export const esEstadoCrm = (e: unknown): e is EstadoCrm => typeof e === "string" && e in ESTADOS_CRM;

export const TIPOS_NOTA = {
  nota: "📝 Nota",
  llamada: "📞 Llamada",
  whatsapp: "💬 WhatsApp",
  email: "✉️ Email",
  visita: "🚗 Visita",
  estado: "🔄 Cambio de estado",
} as const;
export type TipoNota = keyof typeof TIPOS_NOTA;
export const esTipoNota = (t: unknown): t is TipoNota => typeof t === "string" && t in TIPOS_NOTA && t !== "estado";

export const ORIGENES = {
  manual: "Añadido a mano",
  web: "Formulario de la web",
  recomendacion: "Recomendación",
  llamada: "Nos llamó",
  otro: "Otro",
} as const;
export type Origen = keyof typeof ORIGENES;
export const esOrigen = (o: unknown): o is Origen => typeof o === "string" && o in ORIGENES;

/** Enlace de WhatsApp a partir de un teléfono español (9 cifras → +34). */
export function enlaceWhatsApp(telefono: string | null) {
  const cifras = (telefono ?? "").replace(/\D/g, "");
  if (cifras.length < 9) return null;
  return `https://wa.me/${cifras.length === 9 ? "34" + cifras : cifras}`;
}

export type ContactoCrm = {
  id: string;
  nombre: string;
  organizacion: string | null;
  telefono: string | null;
  email: string | null;
  municipio: string | null;
  piscinas: string | null;
  origen: Origen;
  estado: EstadoCrm;
  proxima_accion: string | null;
  proxima_fecha: string | null;
  cliente_id: string | null;
  notas: string | null;
  creado_en: string;
};
export const COLUMNAS_CONTACTO =
  "id, nombre, organizacion, telefono, email, municipio, piscinas, origen, estado, proxima_accion, proxima_fecha, cliente_id, notas, creado_en";
