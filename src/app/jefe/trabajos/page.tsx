import Link from "next/link";
import { jefeActual } from "@/lib/datos";
import { formatear } from "@/lib/fechas";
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

export const metadata = { title: "Trabajos" };

/** Reparaciones y trabajos puntuales: del presupuesto a hecho. */
export default async function Trabajos({ searchParams }: PageProps<"/jefe/trabajos">) {
  const { ver } = await searchParams;
  const pestana = PESTANAS_TRABAJOS.find((p) => p.id === ver) ?? PESTANAS_TRABAJOS[0];
  const { supabase } = await jefeActual();
  const { data, error } = await supabase
    .from("trabajos")
    .select(COLUMNAS_TRABAJO)
    .in("estado", [...pestana.estados])
    .order("creado_en", { ascending: false })
    .limit(200)
    .returns<Trabajo[]>();
  const trabajos = (data ?? []).map(normalizarTrabajo);
  const suma = trabajos.reduce((s, t) => s + totales(t.trabajo_lineas, t.iva).total, 0);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">🔧 Trabajos</h1>
        <Link href="/jefe/trabajos/nuevo" className="boton bg-slate-900 px-4 py-2 text-sm">
          + Presupuesto
        </Link>
      </div>
      <p className="text-sm text-slate-600">
        Todo lo que no es el mantenimiento fijo: reparaciones, cambio de arena, puesta en marcha…
      </p>

      <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-200 p-1 text-sm" role="tablist">
        {PESTANAS_TRABAJOS.map((p) => (
          <Link
            key={p.id}
            href={`/jefe/trabajos?ver=${p.id}`}
            role="tab"
            aria-selected={p.id === pestana.id}
            className={`rounded-lg py-2 text-center font-medium ${p.id === pestana.id ? "bg-white shadow-sm" : "text-slate-600"}`}
          >
            {p.texto}
          </Link>
        ))}
      </div>

      {error && (
        <p className="tarjeta bg-amber-50 text-sm text-amber-900">
          Para usar los trabajos hay que aplicar la migración <strong>0012</strong> en Supabase (SQL Editor).
        </p>
      )}
      {!error && trabajos.length === 0 && (
        <p className="tarjeta text-center text-slate-600">No hay nada aquí todavía.</p>
      )}
      {trabajos.length > 1 && <p className="text-right text-sm text-slate-600">Total: {euros(suma)}</p>}

      <ul className="grid gap-2 lg:grid-cols-2">
        {trabajos.map((t) => (
          <li key={t.id}>
            <Link href={`/jefe/trabajos/${t.id}`} className="tarjeta block space-y-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-slate-500">
                  {codigoTrabajo(t.numero)} · {formatear(t.creado_en.slice(0, 10), { day: "numeric", month: "short" })}
                </span>
                <span className={`rounded-full px-2 py-0.5 font-medium ${ESTADOS_TRABAJO[t.estado].clase}`}>
                  {ESTADOS_TRABAJO[t.estado].texto}
                </span>
              </div>
              <p className="font-semibold">{t.titulo}</p>
              <div className="flex justify-between text-sm text-slate-600">
                <span>
                  {t.piscinas?.clientes?.nombre} · {t.piscinas?.nombre}
                </span>
                <span className="font-semibold text-slate-900">{euros(totales(t.trabajo_lineas, t.iva).total)}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
