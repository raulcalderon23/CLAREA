import Link from "next/link";
import type { ReactNode } from "react";
import { TIPOS_INCIDENCIA } from "@/lib/incidencias";
import type { IncidenciaVista } from "@/lib/incidencias-servidor";

const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Madrid",
  });

/**
 * Una incidencia: tipo, quién avisó, qué pasa y la foto.
 * `enlaceCliente` lleva a la ficha (cambia entre la app del técnico y la de gestión).
 * `children` son las acciones (resolver, reabrir), solo en gestión.
 */
export function TarjetaIncidencia({
  incidencia: i,
  enlaceCliente,
  mostrarPiscina = true,
  children,
}: {
  incidencia: IncidenciaVista;
  enlaceCliente?: (clienteId: string) => string;
  mostrarPiscina?: boolean;
  children?: ReactNode;
}) {
  const tipo = TIPOS_INCIDENCIA[i.tipo] ?? TIPOS_INCIDENCIA.otro;
  const cliente = i.piscinas?.clientes?.nombre ?? "Cliente";
  const resuelta = i.estado === "resuelta";

  return (
    <article className={`tarjeta space-y-2 ${i.urgente && !resuelta ? "ring-red-300" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">
          {tipo.icono} {tipo.texto}
        </span>
        {i.urgente && !resuelta && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">Urgente</span>
        )}
        {resuelta && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">✓ Resuelta</span>
        )}
        <span className="text-slate-500">{fechaHora(i.creado_en)}</span>
      </div>

      {mostrarPiscina && (
        <p className="font-semibold">
          {enlaceCliente && i.piscinas ? (
            <Link href={enlaceCliente(i.piscinas.cliente_id)} className="underline">
              {cliente}
            </Link>
          ) : (
            cliente
          )}
          <span className="font-normal text-slate-600"> · {i.piscinas?.nombre}</span>
        </p>
      )}

      <p className="whitespace-pre-line">{i.descripcion}</p>
      <p className="text-xs text-slate-500">👷 {i.autor?.nombre ?? "Alguien del equipo"}</p>

      {i.fotoUrl && (
        <a href={i.fotoUrl} target="_blank" rel="noreferrer" className="block w-32">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={i.fotoUrl} alt="Foto del problema" className="aspect-square w-full rounded-lg object-cover" />
        </a>
      )}

      {resuelta && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {i.resolucion ? `✓ ${i.resolucion}` : "✓ Resuelta"}
          <span className="block text-xs text-emerald-700">
            {i.resolutor?.nombre ?? ""}
            {i.resuelta_en ? ` · ${fechaHora(i.resuelta_en)}` : ""}
          </span>
        </p>
      )}

      {children}
    </article>
  );
}
