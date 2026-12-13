import Link from "next/link";
import { SelectorTecnico } from "@/components/selector-tecnico";
import { equipo, hoyEnEspana, jefeActual } from "@/lib/datos";
import { esFechaValida, formatear, horaCorta, lunesDe, sumarDias } from "@/lib/fechas";
import { FRECUENCIAS, generarVisitas, type Frecuencia } from "@/lib/planes";
import { COLUMNAS_VISITA_LISTA, ESTADOS, type VisitaLista } from "@/lib/visitas";
import { quitarPlan } from "@/app/(app)/clientes/acciones";
import { asignarPlan, asignarVisita, programarVisitaEquipo } from "../acciones";

export const metadata = { title: "Asignar" };

type VisitaAsignar = VisitaLista & { tecnico_id: string | null };
type Plan = {
  id: string;
  frecuencia: Frecuencia;
  hora: string | null;
  desde: string;
  tecnico_id: string | null;
  piscinas: { nombre: string; cliente_id: string; clientes: { nombre: string } | null } | null;
};
type PiscinaOpcion = { id: string; nombre: string; clientes: { nombre: string } | null };

/** Repartir el trabajo: quién hace cada visita de la semana y las visitas fijas. */
export default async function Asignar({ searchParams }: PageProps<"/jefe/asignar">) {
  const { desde } = await searchParams;
  const { supabase } = await jefeActual();
  const hoy = hoyEnEspana();
  await generarVisitas(supabase, hoy);
  const lunes = lunesDe(typeof desde === "string" && esFechaValida(desde) ? desde : hoy);
  const domingo = sumarDias(lunes, 6);

  const [personas, { data: visitas }, { data: planes }, { data: piscinas }] = await Promise.all([
    equipo(supabase),
    supabase
      .from("visitas")
      .select(`${COLUMNAS_VISITA_LISTA}, tecnico_id`)
      .gte("fecha", lunes)
      .lte("fecha", domingo)
      .order("fecha")
      .order("hora", { nullsFirst: false })
      .order("orden")
      .returns<VisitaAsignar[]>(),
    supabase
      .from("planes_visita")
      .select("id, frecuencia, hora, desde, tecnico_id, piscinas(nombre, cliente_id, clientes(nombre))")
      .eq("activo", true)
      .order("creado_en")
      .returns<Plan[]>(),
    supabase.from("piscinas").select("id, nombre, clientes(nombre)").returns<PiscinaOpcion[]>(),
  ]);

  const lista = visitas ?? [];
  const sinAsignar = lista.filter((v) => !v.tecnico_id).length;
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const opcionesPiscina = (piscinas ?? [])
    .map((p) => ({ id: p.id, texto: `${p.clientes?.nombre ?? "?"} · ${p.nombre}` }))
    .sort((a, b) => a.texto.localeCompare(b.texto, "es"));

  return (
    <>
      <details className="tarjeta" open={lista.length === 0}>
        <summary className="cursor-pointer text-lg font-semibold">➕ Programar visita</summary>
        {opcionesPiscina.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Aún no hay piscinas. Los clientes y piscinas se añaden desde la{" "}
            <Link href="/clientes" className="underline">app del técnico</Link>.
          </p>
        ) : (
          <form action={programarVisitaEquipo} className="mt-3 space-y-3">
            <div>
              <label className="etiqueta" htmlFor="piscina_id">Cliente y piscina</label>
              <select className="campo" id="piscina_id" name="piscina_id" required>
                {opcionesPiscina.map((p) => (
                  <option key={p.id} value={p.id}>{p.texto}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="etiqueta" htmlFor="tecnico_id">Técnico</label>
              <select className="campo" id="tecnico_id" name="tecnico_id" defaultValue="">
                <option value="">— Sin asignar —</option>
                {personas.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="etiqueta" htmlFor="fecha">Día</label>
                <input className="campo" id="fecha" name="fecha" type="date" defaultValue={lunes > hoy ? lunes : hoy} required />
              </div>
              <div>
                <label className="etiqueta" htmlFor="hora">Hora (opcional)</label>
                <input className="campo" id="hora" name="hora" type="time" step={900} />
              </div>
            </div>
            <div>
              <label className="etiqueta" htmlFor="repetir">Repetir</label>
              <select className="campo" id="repetir" name="repetir" defaultValue="">
                <option value="">No, solo ese día</option>
                {Object.entries(FRECUENCIAS).map(([valor, texto]) => (
                  <option key={valor} value={valor}>{texto}</option>
                ))}
              </select>
            </div>
            <button className="boton w-full bg-slate-900">Programar</button>
          </form>
        )}
      </details>

      <div className="flex items-center justify-between gap-2">
        <Link href={`/jefe/asignar?desde=${sumarDias(lunes, -7)}`} className="boton-secundario px-3 py-2" aria-label="Semana anterior">
          ‹
        </Link>
        <div className="text-center">
          <h1 className="text-xl font-bold">
            {formatear(lunes, { day: "numeric", month: "short" })} – {formatear(domingo, { day: "numeric", month: "short" })}
          </h1>
          <p className={`text-sm ${sinAsignar ? "font-semibold text-amber-700" : "text-slate-600"}`}>
            {sinAsignar ? `⚠️ ${sinAsignar} sin asignar` : `${lista.length} visitas, todas asignadas`}
          </p>
        </div>
        <Link href={`/jefe/asignar?desde=${sumarDias(lunes, 7)}`} className="boton-secundario px-3 py-2" aria-label="Semana siguiente">
          ›
        </Link>
      </div>

      {dias.map((dia) => {
        const delDia = lista.filter((v) => v.fecha === dia);
        if (delDia.length === 0) return null;
        return (
          <section key={dia} className="space-y-2">
            <h2 className={`font-semibold capitalize ${dia === hoy ? "text-slate-900" : "text-slate-600"}`}>
              {formatear(dia, { weekday: "long", day: "numeric" })}
              {dia === hoy ? " · hoy" : ""}
            </h2>
            <ul className="space-y-2">
              {delDia.map((v) => (
                <li key={v.id} className="tarjeta grid gap-2 sm:grid-cols-[1fr_14rem] sm:items-center">
                  <Link href={`/jefe/visitas/${v.id}`} className="min-w-0">
                    <p className="truncate font-semibold">
                      {v.hora && <span className="mr-2 text-slate-500">{horaCorta(v.hora)}</span>}
                      {v.piscinas?.clientes?.nombre}
                      <span className="font-normal text-slate-500"> · {v.piscinas?.nombre}</span>
                    </p>
                    <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${ESTADOS[v.estado].clase}`}>
                      {ESTADOS[v.estado].texto}
                    </span>
                  </Link>
                  <SelectorTecnico accion={asignarVisita} campos={{ id: v.id }} tecnicoId={v.tecnico_id} equipo={personas} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section className="space-y-2 pt-4">
        <h2 className="text-lg font-semibold">🔁 Visitas fijas</h2>
        {(planes ?? []).length === 0 && (
          <p className="text-sm text-slate-600">No hay visitas fijas. Créalas con “Repetir” al programar.</p>
        )}
        <ul className="space-y-2">
          {(planes ?? []).map((plan) => (
            <li key={plan.id} className="tarjeta grid gap-2 sm:grid-cols-[1fr_14rem] sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {plan.piscinas?.clientes?.nombre}
                  <span className="font-normal text-slate-500"> · {plan.piscinas?.nombre}</span>
                </p>
                <p className="text-sm text-slate-600">
                  {FRECUENCIAS[plan.frecuencia]}
                  {plan.hora ? ` · ${horaCorta(plan.hora)}` : ""} · desde el{" "}
                  {formatear(plan.desde, { weekday: "long", day: "numeric", month: "short" })}
                </p>
                <details className="mt-1 text-sm">
                  <summary className="cursor-pointer text-slate-500 underline">Quitar</summary>
                  <form action={quitarPlan} className="mt-1">
                    <input type="hidden" name="plan_id" value={plan.id} />
                    <input type="hidden" name="cliente_id" value={plan.piscinas?.cliente_id ?? ""} />
                    <button className="rounded-lg bg-red-600 px-3 py-1 text-sm font-semibold text-white">
                      Sí, quitar (borra sus visitas pendientes)
                    </button>
                  </form>
                </details>
              </div>
              <SelectorTecnico
                accion={asignarPlan}
                campos={{ plan_id: plan.id }}
                tecnicoId={plan.tecnico_id}
                equipo={personas}
              />
            </li>
          ))}
        </ul>
        <p className="text-xs text-slate-500">
          Al cambiar el técnico de una visita fija, también cambian sus visitas pendientes de hoy en adelante.
        </p>
      </section>
    </>
  );
}
