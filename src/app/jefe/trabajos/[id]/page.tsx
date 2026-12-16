import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonImprimir } from "@/components/boton-imprimir";
import { FormularioAccion } from "@/components/formulario-accion";
import { Migas } from "@/components/migas";
import { equipo, hoyEnEspana, jefeActual } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import { informeConfigurado } from "@/lib/informe";
import { codigoTrabajo, ESTADOS_TRABAJO, euros, SIGUIENTES, totales, type EstadoTrabajo } from "@/lib/trabajos";
import { leerTrabajo } from "@/lib/trabajos-servidor";
import { ESTADOS, type EstadoVisita } from "@/lib/visitas";
import { borrarTrabajo, cambiarEstado, enviarPresupuesto, programarTrabajo } from "../acciones";

export const metadata = { title: "Presupuesto" };

const TEXTO_BOTON: Partial<Record<EstadoTrabajo, string>> = {
  enviado: "📨 Marcar como enviado",
  aceptado: "✓ Aceptado por el cliente",
  rechazado: "✕ Rechazado",
  hecho: "✓ Marcar como hecho",
  borrador: "Volver a borrador",
};

type Empresa = { nombre: string; cif: string | null; email: string | null; telefono: string | null };
type VisitaTrabajo = { id: string; fecha: string; hora: string | null; estado: EstadoVisita; tecnico: { nombre: string } | null };

/**
 * Ficha del trabajo. La parte blanca es el presupuesto tal como lo ve el
 * cliente (también al imprimir o guardar en PDF); lo demás es para gestión.
 */
export default async function FichaTrabajo({ params }: PageProps<"/jefe/trabajos/[id]">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const [t, personas, { data: empresa }, { data: visitas }] = await Promise.all([
    leerTrabajo(supabase, id),
    equipo(supabase),
    supabase.from("empresas").select("nombre, cif, email, telefono").single<Empresa>(),
    supabase
      .from("visitas")
      .select("id, fecha, hora, estado, tecnico:perfiles(nombre)")
      .eq("trabajo_id", id)
      .order("fecha")
      .returns<VisitaTrabajo[]>(),
  ]);
  if (!t) notFound();

  const { base, cuota, total, extras } = totales(t.trabajo_lineas, t.iva);
  const cliente = t.piscinas?.clientes;
  const estado = ESTADOS_TRABAJO[t.estado];
  const editable = t.estado === "borrador" || t.estado === "enviado";
  const abierto = t.estado !== "rechazado" && t.estado !== "hecho";

  return (
    <>
      <div className="print:hidden">
        <Migas items={[{ texto: "Trabajos", href: "/jefe/trabajos" }, { texto: codigoTrabajo(t.numero) }]} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${estado.clase}`}>{estado.texto}</span>
        {editable && (
          <Link href={`/jefe/trabajos/${id}/editar`} className="boton-secundario px-3 py-2 text-sm">
            ✏️ Editar
          </Link>
        )}
      </div>

      {/* El presupuesto, tal como sale en el PDF */}
      <article className="tarjeta space-y-4 print:shadow-none print:ring-0">
        <header className="flex flex-wrap justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <p className="font-bold">{empresa?.nombre}</p>
            <p className="text-sm text-slate-600">
              {[empresa?.cif && `CIF ${empresa.cif}`, empresa?.telefono, empresa?.email].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold">Presupuesto {codigoTrabajo(t.numero)}</p>
            <p className="text-sm text-slate-600">
              {formatear(t.creado_en.slice(0, 10), { day: "numeric", month: "long", year: "numeric" })} · válido{" "}
              {t.validez_dias} días
            </p>
          </div>
        </header>

        <div className="text-sm">
          <p className="font-semibold">
            <Link href={`/jefe/clientes/${t.piscinas?.cliente_id}`} className="print:no-underline">
              {cliente?.nombre}
            </Link>{" "}
            · {t.piscinas?.nombre}
          </p>
          <p className="text-slate-600">{[cliente?.direccion, cliente?.municipio].filter(Boolean).join(", ")}</p>
        </div>

        <div>
          <h1 className="text-xl font-bold">{t.titulo}</h1>
          {t.descripcion && <p className="whitespace-pre-line text-slate-700">{t.descripcion}</p>}
        </div>

        {t.trabajo_lineas.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="py-1 font-medium">Concepto</th>
                <th className="py-1 text-right font-medium">Cant.</th>
                <th className="py-1 text-right font-medium">Precio</th>
                <th className="py-1 text-right font-medium">Importe</th>
              </tr>
            </thead>
            <tbody>
              {t.trabajo_lineas.map((l) => (
                <tr key={l.id} className={`border-t border-slate-100 ${l.opcional ? "text-slate-500" : ""}`}>
                  <td className="py-2 pr-2">
                    {l.opcional && <span className="mr-1 rounded bg-slate-100 px-1 text-xs font-semibold">Opcional</span>}
                    {l.concepto}
                  </td>
                  <td className="py-2 text-right">{l.cantidad.toLocaleString("es-ES")}</td>
                  <td className="py-2 text-right">{euros(l.precio)}</td>
                  <td className="py-2 text-right">{euros(l.cantidad * l.precio)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200">
                <td colSpan={3} className="py-1 text-right">Base imponible</td>
                <td className="py-1 text-right">{euros(base)}</td>
              </tr>
              <tr>
                <td colSpan={3} className="py-1 text-right">IVA {t.iva.toLocaleString("es-ES")} %</td>
                <td className="py-1 text-right">{euros(cuota)}</td>
              </tr>
              <tr className="text-base font-bold">
                <td colSpan={3} className="py-1 text-right">Total</td>
                <td className="py-1 text-right">{euros(total)}</td>
              </tr>
              {extras > 0 && (
                <tr className="text-slate-600">
                  <td colSpan={3} className="py-1 text-right">Extras opcionales (sin IVA, no incluidos en el total)</td>
                  <td className="py-1 text-right">{euros(extras)}</td>
                </tr>
              )}
            </tfoot>
          </table>
        ) : (
          <p className="text-sm text-amber-700 print:hidden">Aún no tiene líneas con precio.</p>
        )}
      </article>

      <div className="space-y-4 print:hidden">
        <BotonImprimir texto="⬇️ Descargar PDF / imprimir" />

        {editable && cliente?.email && informeConfigurado() && (
          <section className="tarjeta space-y-2 text-sm">
            <p>
              ✉️ {t.enviado_en ? "Enviado" : "Enviar"} a {cliente.email}
              {t.enviado_en &&
                ` el ${new Date(t.enviado_en).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "Europe/Madrid" })}`}
            </p>
            <FormularioAccion accion={enviarPresupuesto.bind(null, id)} textoBoton={t.enviado_en ? "Reenviar por email" : "Enviar por email"}>
              {null}
            </FormularioAccion>
          </section>
        )}

        <section className="tarjeta space-y-2">
          <h2 className="font-semibold">Estado</h2>
          <div className="flex flex-wrap gap-2">
            {SIGUIENTES[t.estado].map((s) => (
              <form key={s} action={cambiarEstado}>
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="estado" value={s} />
                <button
                  className={
                    s === "aceptado" || s === "hecho"
                      ? "boton bg-emerald-600 px-4 py-2 text-sm"
                      : "boton-secundario px-4 py-2 text-sm"
                  }
                >
                  {TEXTO_BOTON[s]}
                </button>
              </form>
            ))}
          </div>
        </section>

        {abierto && (
          <section className="tarjeta space-y-3">
            <h2 className="font-semibold">📅 Programar el trabajo</h2>
            {(visitas ?? []).length > 0 && (
              <ul className="space-y-1 text-sm">
                {(visitas ?? []).map((v) => (
                  <li key={v.id}>
                    <Link href={`/jefe/visitas/${v.id}`} className="flex items-center justify-between gap-2 underline-offset-2 hover:underline">
                      <span className="capitalize">
                        {formatear(v.fecha, { weekday: "short", day: "numeric", month: "short" })}
                        {v.hora ? ` · ${horaCorta(v.hora)}` : ""} · {v.tecnico?.nombre ?? "Sin técnico"}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${ESTADOS[v.estado].clase}`}>{ESTADOS[v.estado].texto}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <FormularioAccion accion={programarTrabajo.bind(null, id)} textoBoton="Programar visita">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="etiqueta" htmlFor="fecha">Día</label>
                  <input className="campo" type="date" id="fecha" name="fecha" min={hoyEnEspana()} defaultValue={hoyEnEspana()} required />
                </div>
                <div>
                  <label className="etiqueta" htmlFor="hora">Hora</label>
                  <input className="campo" type="time" id="hora" name="hora" />
                </div>
              </div>
              <div>
                <label className="etiqueta" htmlFor="tecnico_id">Técnico</label>
                <select className="campo" id="tecnico_id" name="tecnico_id" defaultValue="">
                  <option value="">Sin asignar</option>
                  {personas.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
              </div>
              {t.estado !== "aceptado" && (
                <p className="text-xs text-slate-500">Al programarlo, el presupuesto pasa a aceptado.</p>
              )}
            </FormularioAccion>
            <p className="text-xs text-slate-500">Cuando el técnico la cierre como hecha, el trabajo queda hecho solo.</p>
          </section>
        )}

        {t.incidencia_id && (
          <Link href="/jefe/incidencias" className="block text-sm text-slate-700 underline">
            Viene de una incidencia avisada por un técnico
          </Link>
        )}

        {(t.estado === "borrador" || t.estado === "rechazado") && (
          <form action={borrarTrabajo} className="text-center">
            <input type="hidden" name="id" value={id} />
            <button className="text-sm text-red-700 underline">Borrar este presupuesto</button>
          </form>
        )}
      </div>
    </>
  );
}
