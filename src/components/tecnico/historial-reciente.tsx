import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { evaluar, RANGOS, type Parametro } from "@/lib/calidad-agua";
import { formatear } from "@/lib/fechas";
import { numeroEs } from "@/lib/lecturas";

const FILAS: Parametro[] = ["cloro_libre", "ph", "cloro_combinado", "temperatura", "acido_isocianurico"];

type Medicion = Partial<Record<Parametro, number | null>> & { id: string; medido_en: string; visita_id: string | null };

/**
 * "Historial reciente" arriba de la parada (como Skimmer): las últimas
 * visitas en columnas, con lecturas y lo que se echó.
 */
export async function HistorialReciente({
  supabase,
  piscinaId,
  sinVisita,
  enlaceTodo,
}: {
  supabase: SupabaseClient;
  piscinaId: string;
  sinVisita?: string;
  enlaceTodo?: string;
}) {
  const { data } = await supabase
    .from("mediciones")
    .select(`id, medido_en, visita_id, ${FILAS.join(", ")}`)
    .eq("piscina_id", piscinaId)
    .order("medido_en", { ascending: false })
    .limit(5)
    .returns<Medicion[]>();
  const columnas = (data ?? []).filter((m) => !sinVisita || m.visita_id !== sinVisita).slice(0, 4);
  if (columnas.length === 0) return null;

  const idsVisita = columnas.map((c) => c.visita_id).filter((v): v is string => !!v);
  const { data: productos } = idsVisita.length
    ? await supabase
        .from("productos_aplicados")
        .select("visita_id, producto, cantidad, unidad")
        .in("visita_id", idsVisita)
        .returns<{ visita_id: string; producto: string; cantidad: number | null; unidad: string | null }[]>()
    : { data: [] };
  const filas = FILAS.filter((p) => columnas.some((c) => c[p] != null));
  const dosisDe = (visitaId: string | null) => (productos ?? []).filter((p) => p.visita_id === visitaId);

  return (
    <section>
      <div className="flex items-end justify-between pr-4">
        <h2 className="titulo-seccion">Historial reciente</h2>
        {enlaceTodo && (
          <Link href={enlaceTodo} className="pb-1.5 text-sm font-semibold text-marca">
            Historial
          </Link>
        )}
      </div>
      <div className="grupo overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500">
              <th className="px-4 py-2 text-left font-medium" />
              {columnas.map((c) => (
                <th key={c.id} className="px-2 py-2 text-right font-semibold capitalize">
                  {formatear(c.medido_en.slice(0, 10), { day: "numeric", month: "short" })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p} className="border-t border-slate-100">
                <th className="px-4 py-2 text-left font-medium text-slate-600">{RANGOS[p].etiqueta}</th>
                {columnas.map((c) => (
                  <td
                    key={c.id}
                    className={`px-2 py-2 text-right font-semibold ${evaluar(p, c[p]) === "fuera" ? "text-red-600" : ""}`}
                  >
                    {c[p] == null ? "—" : numeroEs(Number(c[p]))}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-slate-100 align-top">
              <th className="px-4 py-2 text-left font-medium text-slate-600">Dosis</th>
              {columnas.map((c) => (
                <td key={c.id} className="px-2 py-2 text-right text-xs text-slate-700">
                  {dosisDe(c.visita_id).map((d, i) => (
                    <span key={i} className="block whitespace-nowrap">
                      {d.cantidad != null ? `${numeroEs(Number(d.cantidad))} ${d.unidad ?? ""} ` : ""}
                      {d.producto}
                    </span>
                  ))}
                  {dosisDe(c.visita_id).length === 0 && "—"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
