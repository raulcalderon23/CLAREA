import Link from "next/link";
import { EstadoLocalVisita } from "@/components/estado-local-visita";
import { horaCorta } from "@/lib/fechas";
import { ESTADOS, type VisitaLista } from "@/lib/visitas";

/** Una visita en una lista (ruta de hoy, semana…). */
export function TarjetaVisita({
  visita,
  numero,
  mostrarTecnico,
}: {
  visita: VisitaLista;
  numero?: number;
  mostrarTecnico?: boolean;
}) {
  const c = visita.piscinas?.clientes;
  const direccion = visita.piscinas?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
  const estado = ESTADOS[visita.estado];
  const hora = visita.fin
    ? new Date(visita.fin).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })
    : null;

  return (
    <Link href={`/visitas/${visita.id}`} className="tarjeta block space-y-2">
      <div className="flex items-center gap-3">
        {numero !== undefined && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marca/10 font-bold text-marca">
            {numero}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">
            {visita.hora && <span className="mr-2 text-marca">🕘 {horaCorta(visita.hora)}</span>}
            {c?.nombre}
          </p>
          <p className="truncate text-sm text-slate-600">
            {visita.piscinas?.nombre}
            {direccion ? ` · ${direccion}` : ""}
          </p>
          {mostrarTecnico && (
            <p className="truncate text-xs text-slate-500">👷 {visita.tecnico?.nombre ?? "Sin asignar"}</p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${estado.clase}`}>
          {estado.texto}
          {hora ? ` ${hora}` : ""}
        </span>
      </div>
      <EstadoLocalVisita id={visita.id} />
      {visita.notas && (
        <p className="line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">📝 {visita.notas}</p>
      )}
    </Link>
  );
}
