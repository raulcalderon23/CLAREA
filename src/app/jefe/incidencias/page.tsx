import Link from "next/link";
import { FormularioAccion } from "@/components/formulario-accion";
import { TarjetaIncidencia } from "@/components/tarjeta-incidencia";
import { jefeActual } from "@/lib/datos";
import { leerIncidencias } from "@/lib/incidencias-servidor";
import { reabrirIncidencia, resolverIncidencia } from "./acciones";

export const metadata = { title: "Incidencias" };

/** Avisos de los técnicos: primero las urgentes y las más nuevas. */
export default async function Incidencias({ searchParams }: PageProps<"/jefe/incidencias">) {
  const { ver } = await searchParams;
  const estado = ver === "resueltas" ? "resuelta" : "abierta";
  const { supabase } = await jefeActual();
  const { incidencias, faltaMigracion } = await leerIncidencias(supabase, { estado });

  return (
    <>
      <h1 className="text-2xl font-bold">⚠️ Incidencias</h1>
      <p className="text-sm text-slate-600">
        Lo que avisan los técnicos desde la visita: averías, falta de material, clientes que no abren…
      </p>

      <div className="flex gap-2" role="tablist">
        {[
          { href: "/jefe/incidencias", texto: "Abiertas", activa: estado === "abierta" },
          { href: "/jefe/incidencias?ver=resueltas", texto: "Resueltas", activa: estado === "resuelta" },
        ].map((p) => (
          <Link
            key={p.href}
            href={p.href}
            role="tab"
            aria-selected={p.activa}
            className={`flex-1 rounded-xl py-2 text-center font-medium ${
              p.activa ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"
            }`}
          >
            {p.texto}
          </Link>
        ))}
      </div>

      {faltaMigracion && (
        <p className="tarjeta bg-amber-50 text-sm text-amber-900">
          Para usar las incidencias hay que aplicar la migración <strong>0011</strong> en Supabase (SQL Editor).
        </p>
      )}
      {!faltaMigracion && incidencias.length === 0 && (
        <p className="tarjeta text-center text-slate-600">
          {estado === "abierta" ? "🎉 No hay incidencias abiertas." : "Aún no se ha resuelto ninguna."}
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {incidencias.map((i) => (
          <TarjetaIncidencia key={i.id} incidencia={i} enlaceCliente={(c) => `/jefe/clientes/${c}`}>
            {i.visita_id && (
              <Link href={`/jefe/visitas/${i.visita_id}`} className="block text-sm text-slate-700 underline">
                Ver la visita
              </Link>
            )}
            {i.estado === "abierta" && (
              <Link
                href={`/jefe/trabajos/nuevo?incidencia=${i.id}`}
                className="boton-secundario w-full py-2 text-sm"
              >
                💶 Hacer presupuesto
              </Link>
            )}
            {i.estado === "abierta" ? (
              <details className="rounded-lg bg-slate-50 p-3">
                <summary className="cursor-pointer font-medium">✓ Marcar como resuelta</summary>
                <div className="pt-3">
                  <FormularioAccion accion={resolverIncidencia.bind(null, i.id)} textoBoton="Resuelta">
                    <textarea
                      name="resolucion"
                      className="campo"
                      rows={2}
                      maxLength={2000}
                      placeholder="Qué se ha hecho (opcional): cambiada la junta de la bomba…"
                    />
                  </FormularioAccion>
                </div>
              </details>
            ) : (
              <form action={reabrirIncidencia}>
                <input type="hidden" name="id" value={i.id} />
                <button className="text-sm text-slate-600 underline">Volver a abrir</button>
              </form>
            )}
          </TarjetaIncidencia>
        ))}
      </div>
    </>
  );
}
