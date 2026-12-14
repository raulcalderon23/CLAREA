import Link from "next/link";
import { formatear, horaCorta } from "@/lib/fechas";
import type { EstadoVisita } from "@/lib/visitas";

export type VisitaHorario = {
  id: string;
  fecha: string;
  hora: string | null;
  estado: EstadoVisita;
  piscinas: { nombre: string; clientes: { nombre: string } | null } | null;
  tecnico?: { nombre: string } | null;
};

const COLOR: Record<EstadoVisita, string> = {
  pendiente: "bg-cyan-100 text-cyan-950 ring-cyan-300",
  hecha: "bg-emerald-100 text-emerald-950 ring-emerald-300 line-through decoration-emerald-700/40",
  no_realizada: "bg-red-100 text-red-950 ring-red-300",
};

/**
 * Horario semanal: horas a la izquierda y días arriba (como una agenda).
 * En el móvil se desliza de lado; la columna de horas se queda fija.
 */
export function HorarioSemanal({
  dias,
  hoy,
  visitas,
  enlaceVisita,
  enlaceDia,
  mostrarTecnico = false,
}: {
  dias: string[];
  hoy: string;
  visitas: VisitaHorario[];
  enlaceVisita: (id: string) => string;
  enlaceDia: (dia: string) => string;
  mostrarTecnico?: boolean;
}) {
  const horaDe = (v: VisitaHorario) => (v.hora ? Number(v.hora.slice(0, 2)) : null);
  const conHora = visitas.filter((v) => v.hora);
  const sinHora = visitas.filter((v) => !v.hora);
  const primera = Math.min(8, ...conHora.map((v) => horaDe(v)!));
  const ultima = Math.max(19, ...conHora.map((v) => horaDe(v)!));
  const horas = Array.from({ length: ultima - primera + 1 }, (_, i) => primera + i);
  const columnas = "grid grid-cols-[3rem_repeat(7,minmax(4.4rem,1fr))]";

  const bloque = (v: VisitaHorario) => (
    <Link
      key={v.id}
      href={enlaceVisita(v.id)}
      title={`${v.piscinas?.clientes?.nombre ?? ""} · ${v.piscinas?.nombre ?? ""}`}
      className={`block overflow-hidden rounded-md px-1.5 py-1 text-[11px] leading-tight ring-1 ${COLOR[v.estado]}`}
    >
      {v.hora && <span className="block font-semibold">{horaCorta(v.hora)}</span>}
      <span className="line-clamp-2 hyphens-auto">{v.piscinas?.clientes?.nombre ?? "?"}</span>
      {mostrarTecnico && (
        <span className="block truncate text-[10px] opacity-70">{v.tecnico?.nombre ?? "⚠️ sin asignar"}</span>
      )}
    </Link>
  );

  return (
    <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
      <div className="min-w-[33.8rem] overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        {/* Días arriba */}
        <div className={`${columnas} sticky top-0 border-b border-slate-200 bg-white`}>
          <div className="sticky left-0 z-10 bg-white" />
          {dias.map((dia) => {
            const esHoy = dia === hoy;
            return (
              <Link
                key={dia}
                href={enlaceDia(dia)}
                className={`border-l border-slate-100 py-2 text-center ${esHoy ? "bg-marca text-white" : "text-slate-700"}`}
              >
                <span className="block text-[11px] uppercase">{formatear(dia, { weekday: "short" })}</span>
                <span className="block text-lg font-bold leading-none">{formatear(dia, { day: "numeric" })}</span>
              </Link>
            );
          })}
        </div>

        {/* Visitas sin hora */}
        {sinHora.length > 0 && (
          <div className={`${columnas} border-b border-slate-200 bg-slate-50`}>
            <div className="sticky left-0 z-10 bg-slate-50 px-1 py-2 text-right text-[10px] leading-tight text-slate-500">
              Sin hora
            </div>
            {dias.map((dia) => (
              <div key={dia} className="space-y-1 border-l border-slate-100 p-1">
                {sinHora.filter((v) => v.fecha === dia).map(bloque)}
              </div>
            ))}
          </div>
        )}

        {/* Horas a la izquierda */}
        {horas.map((h) => (
          <div key={h} className={`${columnas} min-h-12 border-b border-slate-100 last:border-b-0`}>
            <div className="sticky left-0 z-10 bg-white pr-1.5 pt-1 text-right text-xs text-slate-500">
              {String(h).padStart(2, "0")}:00
            </div>
            {dias.map((dia) => (
              <div key={dia} className={`space-y-1 border-l border-slate-100 p-1 ${dia === hoy ? "bg-cyan-50/40" : ""}`}>
                {conHora.filter((v) => v.fecha === dia && horaDe(v) === h).map(bloque)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
