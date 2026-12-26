import Link from "next/link";
import { jefeActual } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import {
  codigoTrabajo,
  COLUMNAS_TRABAJO,
  ESTADOS_TRABAJO,
  euros,
  normalizarTrabajo,
  PESTANAS_TRABAJOS,
  totales,
  type Trabajo,
} from "@/lib/trabajos";

export const metadata = { title: "Órdenes de trabajo" };

type VisitaTrabajo = { trabajo_id: string; fecha: string; hora: string | null; tecnico: { nombre: string } | null };

/** Órdenes de trabajo (reparaciones y trabajos puntuales), con pestañas como en Skimmer. */
export default async function Trabajos({ searchParams }: PageProps<"/jefe/trabajos">) {
  const { ver } = await searchParams;
  const pestana = PESTANAS_TRABAJOS.find((p) => p.id === ver) ?? PESTANAS_TRABAJOS[0];
  const { supabase } = await jefeActual();
  const { data, error } = await supabase
    .from("trabajos")
    .select(COLUMNAS_TRABAJO)
    .in("estado", [...pestana.estados])
    .order("creado_en", { ascending: false })
    .limit(300)
    .returns<Trabajo[]>();
  let trabajos = (data ?? []).map(normalizarTrabajo);

  // Visita pendiente de cada trabajo aceptado (fecha y técnico).
  const aceptados = trabajos.filter((t) => t.estado === "aceptado").map((t) => t.id);
  const { data: visitas } = aceptados.length
    ? await supabase
        .from("visitas")
        .select("trabajo_id, fecha, hora, tecnico:perfiles(nombre)")
        .in("trabajo_id", aceptados)
        .eq("estado", "pendiente")
        .order("fecha")
        .returns<VisitaTrabajo[]>()
    : { data: [] };
  const visitaDe = new Map<string, VisitaTrabajo>();
  for (const v of visitas ?? []) if (!visitaDe.has(v.trabajo_id)) visitaDe.set(v.trabajo_id, v);
  if (pestana.id === "sin-programar") trabajos = trabajos.filter((t) => !visitaDe.has(t.id));
  if (pestana.id === "programados")
    trabajos = trabajos
      .filter((t) => visitaDe.has(t.id))
      .sort((a, b) => visitaDe.get(a.id)!.fecha.localeCompare(visitaDe.get(b.id)!.fecha));
  const suma = trabajos.reduce((s, t) => s + totales(t.trabajo_lineas, t.iva).total, 0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Todo lo que no es el mantenimiento fijo: reparaciones, cambio de arena, puesta en marcha…
        </p>
        <Link href="/jefe/trabajos/nuevo" className="boton py-2 text-sm">
          + Nueva orden / presupuesto
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto border-b border-slate-200 text-sm font-semibold" role="tablist">
        {PESTANAS_TRABAJOS.map((p) => (
          <Link
            key={p.id}
            href={`/jefe/trabajos?ver=${p.id}`}
            role="tab"
            aria-selected={p.id === pestana.id}
            className={`-mb-px shrink-0 border-b-2 px-1 pb-2 ${
              p.id === pestana.id ? "border-marca text-marca" : "border-transparent text-slate-500"
            }`}
          >
            {p.texto}
          </Link>
        ))}
      </div>

      {error && (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Para usar los trabajos hay que aplicar la migración <strong>0012</strong> en Supabase (SQL Editor).
        </p>
      )}
      {!error && trabajos.length === 0 && (
        <p className="rounded-xl bg-white p-8 text-center text-slate-600 ring-1 ring-slate-200">No hay nada aquí todavía.</p>
      )}

      {trabajos.length > 0 && (
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
          <table className="w-full text-sm">
            <thead className="hidden bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 md:table-header-group">
              <tr>
                <th className="px-4 py-3 font-semibold">Nº</th>
                <th className="px-4 py-3 font-semibold">Trabajo</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">{pestana.id === "programados" ? "Programado" : "Estado"}</th>
                <th className="px-4 py-3 text-right font-semibold">Importe</th>
              </tr>
            </thead>
            <tbody>
              {trabajos.map((t) => {
                const v = visitaDe.get(t.id);
                return (
                  <tr key={t.id} className="block border-t border-slate-100 py-2 first:border-t-0 hover:bg-slate-50 md:table-row md:py-0">
                    <td className="hidden px-4 py-3 text-slate-500 md:table-cell">{codigoTrabajo(t.numero)}</td>
                    <td className="block px-4 md:table-cell md:py-3">
                      <Link href={`/jefe/trabajos/${t.id}`} className="font-semibold text-marca hover:underline">
                        {t.titulo}
                      </Link>
                      <span className="block text-xs text-slate-500">
                        <span className="md:hidden">{codigoTrabajo(t.numero)} · </span>
                        creado el {formatear(t.creado_en.slice(0, 10), { day: "numeric", month: "short" })}
                      </span>
                    </td>
                    <td className="block px-4 text-slate-700 md:table-cell md:py-3">
                      {t.piscinas?.clientes?.nombre}
                      <span className="block text-xs text-slate-500">{t.piscinas?.nombre}</span>
                    </td>
                    <td className="block px-4 md:table-cell md:py-3">
                      {v ? (
                        <span className="capitalize">
                          {formatear(v.fecha, { weekday: "short", day: "numeric", month: "short" })}
                          {v.hora ? ` · ${horaCorta(v.hora)}` : ""}
                          <span className="block text-xs normal-case text-slate-500">{v.tecnico?.nombre ?? "Sin técnico"}</span>
                        </span>
                      ) : (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ESTADOS_TRABAJO[t.estado].clase}`}>
                          {t.estado === "aceptado" ? "Sin programar" : ESTADOS_TRABAJO[t.estado].texto}
                        </span>
                      )}
                    </td>
                    <td className="block px-4 font-semibold md:table-cell md:py-3 md:text-right">
                      {euros(totales(t.trabajo_lineas, t.iva).total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {trabajos.length > 1 && (
              <tfoot className="border-t border-slate-200 bg-slate-50">
                <tr className="block md:table-row">
                  <td colSpan={4} className="hidden px-4 py-3 text-right text-slate-500 md:table-cell">
                    Total
                  </td>
                  <td className="block px-4 py-3 text-right font-bold md:table-cell">
                    <span className="md:hidden">Total: </span>
                    {euros(suma)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </>
  );
}
