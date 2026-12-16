import type { SupabaseClient } from "@supabase/supabase-js";
import { evaluar, RANGOS, type Parametro } from "@/lib/calidad-agua";
import { formatear } from "@/lib/fechas";

const COLUMNAS: Parametro[] = ["cloro_libre", "ph", "cloro_combinado", "temperatura"];

type Fila = Partial<Record<Parametro, number | null>> & { id: string; medido_en: string; visita_id: string | null };

/**
 * Las últimas lecturas de la piscina, para ver de un vistazo cómo venía el
 * agua antes de echar nada (el "historial" de la parada en Skimmer).
 */
export async function HistorialPiscina({
  supabase,
  piscinaId,
  sinVisita,
}: {
  supabase: SupabaseClient;
  piscinaId: string;
  /** La visita actual, que no cuenta como historial. */
  sinVisita?: string;
}) {
  const { data } = await supabase
    .from("mediciones")
    .select(`id, medido_en, visita_id, ${COLUMNAS.join(", ")}`)
    .eq("piscina_id", piscinaId)
    .order("medido_en", { ascending: false })
    .limit(5)
    .returns<Fila[]>();
  const filas = (data ?? []).filter((f) => !sinVisita || f.visita_id !== sinVisita).slice(0, 4);
  if (filas.length === 0) return null;
  const columnas = COLUMNAS.filter((p) => filas.some((f) => f[p] != null));

  return (
    <details className="tarjeta">
      <summary className="cursor-pointer font-semibold">📈 Últimas lecturas</summary>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-xs text-slate-500">
          <tr>
            <th className="pb-1 font-medium">Día</th>
            {columnas.map((p) => (
              <th key={p} className="pb-1 text-right font-medium">
                {RANGOS[p].etiqueta}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id} className="border-t border-slate-100">
              <td className="py-2 capitalize">{formatear(f.medido_en.slice(0, 10), { weekday: "short", day: "numeric", month: "short" })}</td>
              {columnas.map((p) => (
                <td
                  key={p}
                  className={`py-2 text-right font-medium ${evaluar(p, f[p]) === "fuera" ? "text-red-600" : "text-slate-800"}`}
                >
                  {f[p] == null ? "—" : Number(f[p]).toLocaleString("es-ES")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
