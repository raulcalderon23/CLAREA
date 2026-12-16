import Link from "next/link";
import { horaCorta } from "@/lib/fechas";
import type { VisitaLista } from "@/lib/visitas";

/** Dirección de una visita: la de la piscina o, si no tiene, la del cliente. */
export function direccionVisita(v: VisitaLista) {
  const c = v.piscinas?.clientes;
  return v.piscinas?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
}

/** Enlace para que el móvil abra la navegación (Google Maps o la app que tenga). */
export const enlaceComoLlegar = (direccion: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(direccion)}`;

/** La próxima parada de la ruta, grande y con "Cómo llegar", como en las apps de rutas. */
export function SiguienteParada({ visita, numero }: { visita: VisitaLista; numero: number }) {
  const c = visita.piscinas?.clientes;
  const direccion = direccionVisita(visita);
  return (
    <section className="tarjeta space-y-3 ring-2 ring-marca">
      <p className="text-xs font-semibold uppercase tracking-wide text-marca">Siguiente parada · {numero}</p>
      <div>
        <p className="text-xl font-bold">
          {visita.hora && <span className="mr-2 text-marca">{horaCorta(visita.hora)}</span>}
          {c?.nombre}
        </p>
        <p className="text-slate-600">
          {visita.piscinas?.nombre}
          {direccion ? ` · ${direccion}` : ""}
        </p>
      </div>
      {visita.notas && <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm">📝 {visita.notas}</p>}
      <div className="grid grid-cols-2 gap-2">
        {direccion ? (
          <a href={enlaceComoLlegar(direccion)} target="_blank" rel="noreferrer" className="boton-secundario">
            🧭 Cómo llegar
          </a>
        ) : (
          <span />
        )}
        <Link href={`/visitas/${visita.id}`} className="boton">
          Empezar ›
        </Link>
      </div>
    </section>
  );
}
