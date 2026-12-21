import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sumarDias } from "@/lib/fechas";
import { normalizarTrabajo, totales, type Linea } from "@/lib/trabajos";

/**
 * Datos del Inicio de gestión (al estilo del "Home" de Skimmer):
 * lo que necesita atención y cómo va el negocio. Cada consulta aguanta que
 * falte una migración: entonces cuenta 0 y la tarjeta no sale.
 */
export type Atencion = {
  id: string;
  icono: string;
  cifra: string;
  texto: string;
  href: string;
  urgente?: boolean;
};

const cuenta = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
  const { count, error } = await q;
  return error ? 0 : (count ?? 0);
};

export async function tarjetasAtencion(supabase: SupabaseClient, hoy: string): Promise<Atencion[]> {
  const ayer = sumarDias(hoy, -1);
  const hace7 = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [urgentes, incidencias, material, sinTecnico, noHechasAyer, presupuestos, aceptados] = await Promise.all([
    cuenta(
      supabase.from("incidencias").select("id", { count: "exact", head: true }).eq("estado", "abierta").eq("urgente", true)
    ),
    cuenta(
      supabase.from("incidencias").select("id", { count: "exact", head: true }).eq("estado", "abierta").neq("tipo", "material")
    ),
    cuenta(
      supabase.from("incidencias").select("id", { count: "exact", head: true }).eq("estado", "abierta").eq("tipo", "material")
    ),
    cuenta(
      supabase.from("visitas").select("id", { count: "exact", head: true }).eq("fecha", hoy).is("tecnico_id", null)
    ),
    cuenta(
      supabase.from("visitas").select("id", { count: "exact", head: true }).eq("fecha", ayer).eq("estado", "no_realizada")
    ),
    cuenta(
      supabase
        .from("trabajos")
        .select("id", { count: "exact", head: true })
        .eq("estado", "enviado")
        .lt("enviado_en", hace7)
    ),
    // Aceptados que no tienen ninguna visita pendiente: hay que programarlos.
    supabase
      .from("trabajos")
      .select("id, visitas!visitas_trabajo_id_fkey(estado)")
      .eq("estado", "aceptado")
      .returns<{ id: string; visitas: { estado: string }[] }[]>()
      .then(({ data, error }) => (error ? 0 : (data ?? []).filter((t) => !t.visitas.some((v) => v.estado === "pendiente")).length)),
  ]);

  const tarjetas: (Atencion & { n: number })[] = [
    { id: "urgentes", n: urgentes, icono: "🚨", texto: "incidencias urgentes", href: "/jefe/incidencias", urgente: true },
    { id: "incidencias", n: incidencias - urgentes, icono: "⚠️", texto: "incidencias abiertas", href: "/jefe/incidencias" },
    { id: "sin-tecnico", n: sinTecnico, icono: "👷", texto: "visitas de hoy sin técnico", href: `/jefe/asignar?desde=${hoy}`, urgente: true },
    { id: "no-hechas", n: noHechasAyer, icono: "⏭️", texto: "visitas no hechas ayer", href: `/jefe?fecha=${ayer}` },
    { id: "programar", n: aceptados, icono: "📅", texto: "trabajos aceptados sin programar", href: "/jefe/trabajos?ver=sin-programar" },
    { id: "presupuestos", n: presupuestos, icono: "💶", texto: "presupuestos sin respuesta (+7 días)", href: "/jefe/trabajos" },
    { id: "material", n: material, icono: "📦", texto: "pedidos de material", href: "/jefe/material" },
  ].map((t) => ({ ...t, cifra: String(t.n) }));
  return tarjetas.filter((t) => t.n > 0);
}

export type Salud = {
  visitasHechas: number;
  clientesAtendidos: number;
  porcentajeNoHechas: number | null;
  aceptadoEuros: number;
  hechoEuros: number;
};

/** Últimos 30 días: trabajo hecho, clientes atendidos, visitas perdidas y dinero de trabajos. */
export async function saludNegocio(supabase: SupabaseClient, hoy: string): Promise<Salud> {
  const desde = sumarDias(hoy, -29);
  const desdeIso = new Date(`${desde}T00:00:00`).toISOString();
  const [{ data: visitas }, { data: trabajos }] = await Promise.all([
    supabase
      .from("visitas")
      .select("estado, piscinas(cliente_id)")
      .gte("fecha", desde)
      .lte("fecha", hoy)
      .neq("estado", "pendiente")
      .limit(10000)
      .returns<{ estado: string; piscinas: { cliente_id: string } | null }[]>(),
    supabase
      .from("trabajos")
      .select("estado, iva, decidido_en, hecho_en, trabajo_lineas(cantidad, precio, orden, id, concepto)")
      .in("estado", ["aceptado", "hecho"])
      .or(`decidido_en.gte.${desdeIso},hecho_en.gte.${desdeIso}`)
      .returns<{ estado: string; iva: number; decidido_en: string | null; hecho_en: string | null; trabajo_lineas: (Linea & { id: string; orden: number })[] }[]>(),
  ]);

  const v = visitas ?? [];
  const hechas = v.filter((x) => x.estado === "hecha");
  const total = (t: { iva: number; trabajo_lineas: (Linea & { id: string; orden: number })[] }) =>
    totales(normalizarTrabajo(t).trabajo_lineas, Number(t.iva)).base;
  const ts = trabajos ?? [];
  return {
    visitasHechas: hechas.length,
    clientesAtendidos: new Set(hechas.map((x) => x.piscinas?.cliente_id).filter(Boolean)).size,
    porcentajeNoHechas: v.length ? Math.round(((v.length - hechas.length) / v.length) * 100) : null,
    aceptadoEuros: ts.filter((t) => t.decidido_en && t.decidido_en >= desdeIso).reduce((s, t) => s + total(t), 0),
    hechoEuros: ts.filter((t) => t.estado === "hecho" && t.hecho_en && t.hecho_en >= desdeIso).reduce((s, t) => s + total(t), 0),
  };
}
