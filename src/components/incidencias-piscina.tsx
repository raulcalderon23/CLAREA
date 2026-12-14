import type { SupabaseClient } from "@supabase/supabase-js";
import { AvisarIncidencia } from "@/components/avisar-incidencia";
import { TarjetaIncidencia } from "@/components/tarjeta-incidencia";
import { leerIncidencias } from "@/lib/incidencias-servidor";

/**
 * Para el técnico: los avisos que siguen abiertos en esta piscina (para no
 * repetirlos y saber qué está pendiente) y el botón para avisar de uno nuevo.
 */
export async function IncidenciasPiscina({
  supabase,
  empresaId,
  piscinaId,
  visitaId,
}: {
  supabase: SupabaseClient;
  empresaId: string;
  piscinaId: string;
  visitaId?: string;
}) {
  const { incidencias, faltaMigracion } = await leerIncidencias(supabase, { piscinaId, estado: "abierta", limite: 10 });
  if (faltaMigracion) return null;

  return (
    <>
      {incidencias.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">⚠️ Avisos abiertos en esta piscina</h2>
          {incidencias.map((i) => (
            <TarjetaIncidencia key={i.id} incidencia={i} mostrarPiscina={false} />
          ))}
        </section>
      )}
      <AvisarIncidencia empresaId={empresaId} piscinaId={piscinaId} visitaId={visitaId ?? null} />
    </>
  );
}
