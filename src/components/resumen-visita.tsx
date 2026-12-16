import { evaluar, RANGOS, type Parametro } from "@/lib/calidad-agua";
import { textoTarea } from "@/lib/checklist";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES } from "@/lib/piscinas";
import { cantidadTexto, type Tratamiento } from "@/lib/fitosanitarios";

export type MedicionResumen = Partial<Record<Parametro, number | null>> & { transparencia_ok: boolean | null };

/** Lo que se hizo en una visita terminada: agua, tareas, productos y fotos. */
export function ResumenVisita({
  medicion,
  tareas,
  productos,
  tratamientos = [],
  fotos,
}: {
  medicion: MedicionResumen | null;
  tareas: string[];
  productos: { producto: string; cantidad: number | null; unidad: string | null }[];
  tratamientos?: Tratamiento[];
  fotos: { id: string; url: string; momento?: "antes" | "despues" | null }[];
}) {
  const visita = { tareas, productos_aplicados: productos };
  return (
    <>
      {medicion && (
        <section className="tarjeta space-y-2">
          <h2 className="text-lg font-semibold">💧 Agua</h2>
          <ul className="text-sm">
            {[...MEDICIONES_PRINCIPALES, ...MEDICIONES_EXTRA]
              .filter((p) => medicion[p] != null)
              .map((p) => {
                const fuera = evaluar(p, medicion[p]) === "fuera";
                return (
                  <li key={p} className="flex justify-between border-t border-slate-100 py-2">
                    <span>{RANGOS[p].etiqueta}</span>
                    <span className={fuera ? "font-semibold text-red-600" : "font-semibold text-emerald-700"}>
                      {fuera ? "⚠ " : ""}
                      {Number(medicion[p]).toLocaleString("es-ES")} {RANGOS[p].unidad}
                    </span>
                  </li>
                );
              })}
            {medicion.transparencia_ok && (
              <li className="flex justify-between border-t border-slate-100 py-2">
                <span>Transparencia</span>
                <span className="font-semibold text-emerald-700">Se ve el fondo</span>
              </li>
            )}
          </ul>
        </section>
      )}

      {visita.tareas?.length > 0 && (
        <section className="tarjeta space-y-1">
          <h2 className="mb-1 text-lg font-semibold">✅ Tareas</h2>
          {visita.tareas.map((id) => (
            <p key={id} className="text-sm">✓ {textoTarea(id)}</p>
          ))}
        </section>
      )}

      {visita.productos_aplicados.length > 0 && (
        <section className="tarjeta space-y-1">
          <h2 className="mb-1 text-lg font-semibold">🧪 Productos</h2>
          {visita.productos_aplicados.map((p, i) => (
            <p key={i} className="text-sm">
              {p.producto}
              {p.cantidad != null ? ` · ${Number(p.cantidad).toLocaleString("es-ES")} ${p.unidad ?? ""}` : ""}
            </p>
          ))}
        </section>
      )}

      {tratamientos.length > 0 && (
        <section className="tarjeta space-y-2">
          <h2 className="text-lg font-semibold">☣️ Tratamientos fitosanitarios</h2>
          {tratamientos.map((t) => (
            <div key={t.id} className="border-t border-slate-100 pt-2 text-sm">
              <p className="font-semibold">
                {t.producto}
                {t.num_registro ? ` · nº ${t.num_registro}` : ""}
              </p>
              <p className="text-slate-600">
                {[t.plaga, t.dosis, cantidadTexto(t), t.superficie_m2 ? `${Number(t.superficie_m2).toLocaleString("es-ES")} m²` : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {t.plazo_reentrada_h ? <p className="text-amber-800">No entrar en {t.plazo_reentrada_h} h</p> : null}
            </div>
          ))}
        </section>
      )}

      {fotos.length > 0 && (
        <section className="tarjeta space-y-2">
          <h2 className="text-lg font-semibold">📷 Fotos</h2>
          {fotos.some((f) => f.momento)
            ? (
                [
                  ["Antes", fotos.filter((f) => f.momento === "antes")],
                  ["Después", fotos.filter((f) => f.momento === "despues")],
                  ["Otras", fotos.filter((f) => !f.momento)],
                ] as const
              )
                .filter(([, lista]) => lista.length > 0)
                .map(([titulo, lista]) => (
                  <div key={titulo} className="space-y-1">
                    <p className="text-sm font-semibold text-slate-600">{titulo}</p>
                    <Cuadricula fotos={lista} />
                  </div>
                ))
            : <Cuadricula fotos={fotos} />}
        </section>
      )}
    </>
  );
}

function Cuadricula({ fotos }: { fotos: readonly { id: string; url: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {fotos.map((f) => (
        <a key={f.id} href={f.url} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.url} alt="Foto de la visita" className="aspect-square w-full rounded-lg object-cover" />
        </a>
      ))}
    </div>
  );
}
