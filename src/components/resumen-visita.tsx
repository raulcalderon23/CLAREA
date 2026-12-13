import { evaluar, RANGOS, type Parametro } from "@/lib/calidad-agua";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES, TAREAS_PISCINA } from "@/lib/piscinas";

export type MedicionResumen = Partial<Record<Parametro, number | null>> & { transparencia_ok: boolean | null };

/** Lo que se hizo en una visita terminada: agua, tareas, productos y fotos. */
export function ResumenVisita({
  medicion,
  tareas,
  productos,
  fotos,
}: {
  medicion: MedicionResumen | null;
  tareas: string[];
  productos: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos: { id: string; url: string }[];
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
          {TAREAS_PISCINA.filter((t) => visita.tareas.includes(t.id)).map((t) => (
            <p key={t.id} className="text-sm">✓ {t.texto}</p>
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

      {fotos.length > 0 && (
        <section className="tarjeta space-y-2">
          <h2 className="text-lg font-semibold">📷 Fotos</h2>
          <div className="grid grid-cols-3 gap-2">
            {fotos.map((f) => (
              <a key={f.id} href={f.url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt="Foto de la visita" className="aspect-square w-full rounded-lg object-cover" />
              </a>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
