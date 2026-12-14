import Link from "next/link";
import { BotonOrdenarRuta } from "@/components/boton-ordenar-ruta";
import { PrimerosPasos } from "@/components/primeros-pasos";
import { equipo, hoyEnEspana, jefeActual } from "@/lib/datos";
import { esFechaValida, formatear, horaCorta, sumarDias } from "@/lib/fechas";
import { contarAbiertas } from "@/lib/incidencias-servidor";
import { generarVisitas } from "@/lib/planes";
import { COLUMNAS_VISITA_LISTA, ESTADOS, type VisitaLista } from "@/lib/visitas";

export const metadata = { title: "Panel" };

type VisitaPanel = VisitaLista & { tecnico_id: string | null; informe_enviado_en: string | null };

/** Cómo va el día de todo el equipo: estado y notas de cada visita. */
export default async function Panel({ searchParams }: PageProps<"/jefe">) {
  const { fecha: pedida } = await searchParams;
  const { supabase } = await jefeActual();
  const hoy = hoyEnEspana();
  await generarVisitas(supabase, hoy);
  const fecha = typeof pedida === "string" && esFechaValida(pedida) ? pedida : hoy;
  const esHoy = fecha === hoy;

  const [personas, { data: visitas, error }] = await Promise.all([
    equipo(supabase),
    supabase
      .from("visitas")
      .select(`${COLUMNAS_VISITA_LISTA}, tecnico_id, informe_enviado_en`)
      .eq("fecha", fecha)
      .order("hora", { nullsFirst: false })
      .order("orden")
      .order("creado_en")
      .returns<VisitaPanel[]>(),
  ]);

  const [{ count: numClientes }, { count: numPlanes }, { count: numEjemplo }, { count: seguimientos }, incidencias] = await Promise.all([
    supabase.from("clientes").select("id", { count: "exact", head: true }),
    supabase.from("planes_visita").select("id", { count: "exact", head: true }).eq("activo", true),
    supabase.from("clientes").select("id", { count: "exact", head: true }).like("nombre", "% (ejemplo)"),
    // Si falta la migración 0010 da error y simplemente no se muestra.
    supabase
      .from("crm_contactos")
      .select("id", { count: "exact", head: true })
      .lte("proxima_fecha", hoy)
      .not("estado", "in", "(cliente,perdido)"),
    contarAbiertas(supabase),
  ]);

  const lista = visitas ?? [];
  const cuenta = (estado: string) => lista.filter((v) => v.estado === estado).length;
  const grupos = [
    ...personas.map((p) => ({ id: p.id, nombre: p.nombre, visitas: lista.filter((v) => v.tecnico_id === p.id) })),
    { id: "", nombre: "Sin asignar", visitas: lista.filter((v) => !v.tecnico_id) },
  ].filter((g) => g.visitas.length > 0);

  return (
    <>
      <PrimerosPasos
        clientes={numClientes ?? 0}
        equipo={personas.length}
        planes={numPlanes ?? 0}
        hayEjemplo={(numEjemplo ?? 0) > 0}
      />

      <Link
        href="/jefe/incidencias"
        className={`tarjeta flex items-center justify-between ${incidencias > 0 ? "bg-red-50 ring-red-300" : "lg:hidden"}`}
      >
        <span>
          ⚠️{" "}
          {incidencias > 0 ? (
            <>
              <strong>{incidencias}</strong> {incidencias === 1 ? "incidencia abierta" : "incidencias abiertas"}
            </>
          ) : (
            "Incidencias: ninguna abierta"
          )}
        </span>
        <span aria-hidden>›</span>
      </Link>

      {esHoy && (seguimientos ?? 0) > 0 && (
        <Link href="/jefe/crm" className="tarjeta flex items-center justify-between bg-amber-50 ring-amber-300">
          <span>
            🤝 <strong>{seguimientos}</strong> {seguimientos === 1 ? "seguimiento" : "seguimientos"} del CRM para hoy
          </span>
          <span aria-hidden>›</span>
        </Link>
      )}

      <div className="flex items-center justify-between gap-2">
        <Link href={`/jefe?fecha=${sumarDias(fecha, -1)}`} className="boton-secundario px-3 py-2" aria-label="Día anterior">
          ‹
        </Link>
        <h1 className="text-center text-xl font-bold capitalize">
          {esHoy ? "Hoy" : formatear(fecha, { weekday: "long" })}, {formatear(fecha, { day: "numeric", month: "long" })}
        </h1>
        <Link href={`/jefe?fecha=${sumarDias(fecha, 1)}`} className="boton-secundario px-3 py-2" aria-label="Día siguiente">
          ›
        </Link>
      </div>
      {!esHoy && (
        <Link href="/jefe" className="block text-center text-sm text-slate-700 underline">
          Volver a hoy
        </Link>
      )}

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="tarjeta py-3">
          <p className="text-2xl font-bold text-emerald-700">{cuenta("hecha")}</p>
          <p className="text-xs text-slate-600">Hechas</p>
        </div>
        <div className="tarjeta py-3">
          <p className="text-2xl font-bold text-slate-800">{cuenta("pendiente")}</p>
          <p className="text-xs text-slate-600">Pendientes</p>
        </div>
        <div className="tarjeta py-3">
          <p className="text-2xl font-bold text-red-600">{cuenta("no_realizada")}</p>
          <p className="text-xs text-slate-600">No hechas</p>
        </div>
      </div>

      {error && <p className="text-red-600">No se pudo cargar el día: {error.message}</p>}
      {lista.length === 0 && !error && (
        <div className="tarjeta text-center text-slate-600">
          No hay visitas este día.{" "}
          <Link href={`/jefe/asignar?desde=${fecha}`} className="underline">
            Programar una
          </Link>
        </div>
      )}

      {grupos.map((g) => {
        const hechas = g.visitas.filter((v) => v.estado !== "pendiente").length;
        return (
          <section key={g.id || "sin"} className="space-y-2">
            <div className="flex items-baseline justify-between">
              <h2 className={`text-lg font-semibold ${g.id ? "" : "text-amber-700"}`}>
                {g.id ? "👷" : "⚠️"} {g.nombre}
              </h2>
              <span className="text-sm text-slate-600">
                {hechas}/{g.visitas.length} terminadas
              </span>
            </div>
            {g.id && g.visitas.filter((v) => v.estado === "pendiente" && !v.hora).length > 1 && (
              <BotonOrdenarRuta fecha={fecha} usarUbicacion={false} tecnicoId={g.id} compacto />
            )}
            <ul className="space-y-2">
              {g.visitas.map((v) => {
                const estado = ESTADOS[v.estado];
                const c = v.piscinas?.clientes;
                return (
                  <li key={v.id}>
                    <Link href={`/jefe/visitas/${v.id}`} className="tarjeta block space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="min-w-0 truncate font-semibold">
                          {v.hora && <span className="mr-2 text-slate-500">{horaCorta(v.hora)}</span>}
                          {c?.nombre}
                          <span className="font-normal text-slate-500"> · {v.piscinas?.nombre}</span>
                        </p>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${estado.clase}`}>
                          {estado.texto}
                        </span>
                      </div>
                      {v.notas && <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">📝 {v.notas}</p>}
                      {v.estado === "hecha" && (
                        <p className="text-xs text-slate-500">
                          {v.informe_enviado_en ? "✉️ Informe enviado al cliente" : "✉️ Informe sin enviar"}
                        </p>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
