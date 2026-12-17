// Alta de clientes por enlace: lo que rellena el cliente y cómo se convierte
// en cliente + piscina cuando gestión lo acepta. Sin "server-only": lo usan
// también el formulario público y la bandeja de gestión.
import { aNumero } from "@/lib/calidad-agua";

export type ServicioAlta = "piscina" | "jardin";

/** Datos de la piscina que da el cliente (todo opcional: muchos no los saben). */
export type DetallesPiscina = {
  volumen_m3?: number | null;
  largo?: number | null;
  ancho?: number | null;
  profundidad?: number | null;
  desinfeccion?: "cloro" | "salino" | "bromo" | "otro" | "no_se" | null;
  cubierta?: boolean;
  mascotas?: boolean;
};

export type SolicitudAlta = {
  id: string;
  servicio: ServicioAlta;
  estado: "pendiente" | "aceptada" | "descartada";
  nombre: string;
  tipo: "particular" | "comunidad" | "hotel" | "otro";
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  municipio: string | null;
  codigo_postal: string | null;
  detalles: DetallesPiscina;
  acceso: string | null;
  horario: string | null;
  comentarios: string | null;
  cliente_id: string | null;
  creado_en: string;
};

export const TIPOS_CLIENTE = [
  { valor: "particular", texto: "Particular (casa, chalet)" },
  { valor: "comunidad", texto: "Comunidad de vecinos" },
  { valor: "hotel", texto: "Hotel / alojamiento" },
  { valor: "otro", texto: "Otro" },
] as const;

export const TRATAMIENTOS = [
  { valor: "cloro", texto: "Cloro" },
  { valor: "salino", texto: "Sal (clorador salino)" },
  { valor: "bromo", texto: "Bromo" },
  { valor: "otro", texto: "Otro" },
  { valor: "no_se", texto: "No lo sé" },
] as const;

export const HORARIOS = ["Por la mañana", "Por la tarde", "Me da igual"] as const;

const texto = (f: FormData, k: string, max = 300) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
};

/** Número positivo y razonable (evita 0, negativos y erratas enormes). */
const medida = (f: FormData, k: string, max: number) => {
  const n = aNumero(texto(f, k, 20));
  return n !== null && n > 0 && n <= max ? Math.round(n * 100) / 100 : null;
};

/** Lee el formulario público y lo deja listo para enviar_alta(). */
export function leerFormularioAlta(f: FormData) {
  const tratamiento = texto(f, "desinfeccion", 20);
  const detalles: DetallesPiscina = {
    volumen_m3: medida(f, "volumen_m3", 5000),
    largo: medida(f, "largo", 100),
    ancho: medida(f, "ancho", 100),
    profundidad: medida(f, "profundidad", 10),
    desinfeccion: TRATAMIENTOS.some((t) => t.valor === tratamiento)
      ? (tratamiento as DetallesPiscina["desinfeccion"])
      : null,
    cubierta: f.has("cubierta"),
    mascotas: f.has("mascotas"),
  };
  return {
    nombre: texto(f, "nombre", 200),
    tipo: texto(f, "tipo", 20) ?? "particular",
    telefono: texto(f, "telefono", 50),
    email: texto(f, "email", 200),
    direccion: texto(f, "direccion", 300),
    municipio: texto(f, "municipio", 200),
    codigo_postal: texto(f, "codigo_postal", 10),
    acceso: texto(f, "acceso", 1000),
    horario: texto(f, "horario", 100),
    comentarios: texto(f, "comentarios", 2000),
    detalles,
  };
}

/** Volumen que da el cliente o, si no lo sabe, el que sale de las medidas. */
export function volumenEstimado(d: DetallesPiscina): { m3: number | null; calculado: boolean } {
  if (d.volumen_m3) return { m3: d.volumen_m3, calculado: false };
  if (d.largo && d.ancho && d.profundidad) {
    return { m3: Math.round(d.largo * d.ancho * d.profundidad * 10) / 10, calculado: true };
  }
  return { m3: null, calculado: false };
}

/** Notas del cliente: acceso, horario, mascotas y comentarios en un solo texto. */
export function notasCliente(s: Pick<SolicitudAlta, "acceso" | "horario" | "comentarios" | "detalles">) {
  return (
    [
      s.acceso && `Acceso: ${s.acceso}`,
      s.horario && `Horario preferido: ${s.horario}`,
      s.detalles?.mascotas && "Hay mascotas",
      s.comentarios && `Comentarios: ${s.comentarios}`,
    ]
      .filter(Boolean)
      .join("\n") || null
  );
}

/** Fila de "piscinas" que se crea al aceptar (sin empresa ni cliente). */
export function piscinaDeSolicitud(s: SolicitudAlta) {
  const d = s.detalles ?? {};
  const { m3, calculado } = volumenEstimado(d);
  const medidas =
    d.largo || d.ancho || d.profundidad
      ? `Medidas según el cliente: ${d.largo ?? "?"} × ${d.ancho ?? "?"} m, ${d.profundidad ?? "?"} m de profundidad media`
      : null;
  return {
    nombre: "Piscina",
    // Comunidades y hoteles: piscina de uso colectivo (registro sanitario).
    uso: s.tipo === "comunidad" || s.tipo === "hotel" ? "colectiva" : "privada",
    desinfeccion: d.desinfeccion && d.desinfeccion !== "no_se" ? d.desinfeccion : "cloro",
    volumen_m3: m3,
    cubierta: !!d.cubierta,
    notas:
      [
        medidas,
        calculado && "Volumen calculado con las medidas: revisarlo en la primera visita",
        d.desinfeccion === "no_se" && "El cliente no sabe el tratamiento: revisarlo en la primera visita",
      ]
        .filter(Boolean)
        .join("\n") || null,
  };
}

/** Para comparar teléfonos escritos de formas distintas (+34, espacios…). */
export const telefonoNormalizado = (t: string | null | undefined) => {
  const d = (t ?? "").replace(/\D/g, "");
  return d.length > 9 && d.startsWith("34") ? d.slice(2) : d;
};

/** Texto que gestión manda por WhatsApp a sus clientes con el enlace. */
export const mensajeAlta = (empresa: string, enlace: string) =>
  `Hola, somos ${empresa}. Para organizar el mantenimiento de tu piscina, ¿puedes rellenar este formulario? Son 2 minutos: ${enlace}`;
