import Link from "next/link";
import { BotonOrdenarRuta } from "@/components/boton-ordenar-ruta";
import { PrimerosPasos } from "@/components/primeros-pasos";
import { equipo, hoyEnEspana, jefeActual, serviciosEmpresa } from "@/lib/datos";
import { esFechaValida, formatear, horaCorta, sumarDias } from "@/lib/fechas";
import { saludNegocio, tarjetasAtencion } from "@/lib/inicio-gestion";
import { generarVisitas } from "@/lib/planes";
import { euros } from "@/lib/trabajos";
import { COLUMNAS_VISITA_LISTA, ESTADOS, type VisitaLista } from "@/lib/visitas";

export const metadata = { title: "Inicio" };

type VisitaPanel = VisitaLista & { tecnico_id: string | null; informe_enviado_en: string | null };

const saludo = () => {
  const h = Number(new Intl.DateTimeFormat("es-ES", { hour: "numeric", hour12: false, timeZone: "Europe/Madrid" }).format(new Date()));
  return h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
};

/**
 * Inicio de gestión: primero lo que necesita atención, luego cómo va el día
 * de cada técnico y, al final, cómo va el negocio en los últimos 30 días.
 */
export default async function Inicio({ searchParams }: PageProps<"/jefe">) {
  const { fecha: pedida } = await searchParams;
  const { supabase, perfil } = await jefeActual();
  const { servicios } = await serviciosEmpresa(supabase);
  const hoy = hoyEnEspana();
  await generarVisitas(supabase, hoy);
  const fecha = typeof pedida === "string" && esFechaValida(pedida) ? pedida : hoy;
  const esHoy = fecha === hoy;

  const [personas, { data: visitas, error }, atencion, salud, conteos] = await Promise.all([
    equipo(supabase),
    supabase
      .from("visitas")
      .select(`${COLUMNAS_VISITA_LISTA}, tecnico_id, informe_enviado_en`)
      .eq("fecha", fecha)
      .order("hora", { nullsFirst: false })
      .order("orden")
      .order("creado_en")
      .returns<VisitaPanel[]>(),
    tarjetasAtencion(supabase, hoy),
    saludNegocio(supabase, hoy),
    Promise.all([
      supabase.from("clientes").select("id", { count: "exact", head: true }),
      supabase.from("planes_visita").select("id", { count: "exact", head: true }).eq("activo", true),
      supabase.from("clientes").select("id", { count: "exact", head: true }).like("nombre", "% (ejemplo)"),
    ]),
  ]);
  const [{ count: numClientes }, { count: numPlanes }, { count: numEjemplo }] = conteos;

  const lista = visitas ?? [];
  const cuenta = (estado: string) => lista.filter((v) => v.estado === estado).length;
  const grupos = [
    ...personas.map((p) => ({ id: p.id, nombre: p.nombre, visitas: lista.filter((v) => v.tecnico_id === p.id) })),
    { id: "", nombre: "Sin asignar", visitas: lista.filter((v) => !v.tecnico_id) },
  ].filter((g) => g.visitas.length > 0);

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">
          {saludo()}, {perfil.nombre.split(" ")[0]}
        </h1>
        <p className="capitalize text-slate-600">{formatear(hoy, { weekday: "long", day: "numeric", month: "long" })}</p>
      </div>

      <PrimerosPasos
        clientes={numClientes ?? 0}
        equipo={personas.length}
        planes={numPlanes ?? 0}
        hayEjemplo={(numEjemplo ?? 0) > 0}
      />

      {/* Necesita tu atención */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Necesita tu atención</h2>
        {atencion.length === 0 ? (
          <p className="tarjeta text-sm text-slate-600">✓ Todo en orden: nada pendiente.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {atencion.map((a) => (
              <li key={a.id}>
                <Link
                  href={a.href}
                  className={`tarjeta flex h-full flex-col gap-1 ${a.urgente ? "bg-red-50 ring-red-300" : "bg-amber-50 ring-amber-200"}`}
                >
                  <span className="flex items-center justify-between">
                    <span className={`text-3xl font-bold ${a.urgente ? "text-red-700" : "text-amber-900"}`}>{a.cifra}</span>
                    <span className="text-2xl" aria-hidden>{a.icono}</span>
                  </span>
                  <span className="text-sm leading-tight text-slate-700">{a.texto}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2 text-sm lg:hidden">
          <Link href="/jefe/incidencias" className="boton-secundario flex-1 py-2 text-slate-700 ring-slate-200">
            ⚠️ Incidencias
          </Link>
          <Link href="/jefe/material" className="boton-secundario flex-1 py-2 text-slate-700 ring-slate-200">
            📦 Material
          </Link>
          {servicios.includes("jardineria") && (
            <Link href="/jefe/fitosanitarios" className="boton-secundario flex-1 py-2 text-slate-700 ring-slate-200">
              ☣️ Fito
            </Link>
          )}
          <Link href="/jefe/ajustes" className="boton-secundario flex-1 py-2 text-slate-700 ring-slate-200">
            ⚙️ Ajustes
          </Link>
        </div>
      </section>

      {/* El día del equipo */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link href={`/jefe?fecha=${sumarDias(fecha, -1)}`} className="boton-secundario px-3 py-2" aria-label="Día anterior">
            ‹
          </Link>
          <h2 className="text-center text-lg font-semibold capitalize">
            {esHoy ? "Hoy" : formatear(fecha, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          <Link href={`/jefe?fecha=${sumarDias(fecha, 1)}`} className="boton-secundario px-3 py-2" aria-label="Día siguiente">
            ›
          </Link>
        </div>
        {!esHoy && (
          <Link href="/jefe" className="block text-center text-sm text-slate-700 underline">
            Volver a hoy
          </Link>
        )}

        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { n: lista.length, texto: "Paradas", clase: "text-slate-900" },
            { n: cuenta("hecha"), texto: "Hechas", clase: "text-emerald-700" },
            { n: cuenta("pendiente"), texto: "Pendientes", clase: "text-slate-700" },
            { n: cuenta("no_realizada"), texto: "No hechas", clase: "text-red-600" },
          ].map((c) => (
            <div key={c.texto} className="tarjeta px-1 py-3">
              <p className={`text-2xl font-bold ${c.clase}`}>{c.n}</p>
              <p className="text-xs text-slate-600">{c.texto}</p>
            </div>
          ))}
        </div>

        {error && <p className="text-red-600">No se pudo cargar el día: {error.message}</p>}
        {lista.length === 0 && !error && (
          <div className="tarjeta text-center text-slate-600">
            No hay visitas este día.{" "}
            <Link href={`/jefe/asignar?desde=${fecha}`} className="underline">
              Programar una
            </Link>
          </div>
        )}

        {grupos.map((g) => {
          const terminadas = g.visitas.filter((v) => v.estado !== "pendiente").length;
          const siguiente = g.visitas.find((v) => v.estado === "pendiente");
          const progreso = Math.round((terminadas / g.visitas.length) * 100);
          return (
            <details key={g.id || "sin"} className="tarjeta group space-y-3" open={!g.id}>
              <summary className="cursor-pointer list-none space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`font-semibold ${g.id ? "" : "text-amber-700"}`}>
                    {g.id ? "👷" : "⚠️"} {g.nombre}
                  </p>
                  <p className="text-sm text-slate-600">
                    {terminadas}/{g.visitas.length} <span className="text-slate-400 group-open:rotate-90">›</span>
                  </p>
                </div>
                {g.id && (
                  <>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-label={`${progreso} % hecho`}>
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progreso}%` }} />
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {siguiente
                        ? `Siguiente: ${siguiente.piscinas?.clientes?.nombre ?? ""}${siguiente.hora ? ` a las ${horaCorta(siguiente.hora)}` : ""}`
                        : "✓ Ruta terminada"}
                    </p>
                  </>
                )}
              </summary>

              {g.id && g.visitas.filter((v) => v.estado === "pendiente" && !v.hora).length > 1 && (
                <BotonOrdenarRuta fecha={fecha} usarUbicacion={false} tecnicoId={g.id} compacto />
              )}
              <ol className="divide-y divide-slate-100">
                {g.visitas.map((v, i) => {
                  const estado = ESTADOS[v.estado];
                  const c = v.piscinas?.clientes;
                  return (
                    <li key={v.id}>
                      <Link href={`/jefe/visitas/${v.id}`} className="block space-y-1 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="min-w-0 truncate">
                            <span className="mr-2 text-slate-400">{i + 1}</span>
                            {v.hora && <span className="mr-2 text-slate-500">{horaCorta(v.hora)}</span>}
                            <span className="font-medium">{c?.nombre}</span>
                            <span className="text-slate-500"> · {v.piscinas?.nombre}</span>
                          </p>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${estado.clase}`}>
                            {estado.texto}
                          </span>
                        </div>
                        {v.notas && <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">📝 {v.notas}</p>}
                        {v.estado === "hecha" && (
                          <p className="text-xs text-slate-500">
                            {v.informe_enviado_en ? "✉️ Informe enviado al cliente" : "✉️ Informe sin enviar"}
                          </p>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </details>
          );
        })}
      </section>

      {/* Cómo va el negocio */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Últimos 30 días</h2>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {[
            { cifra: String(salud.visitasHechas), texto: "visitas hechas" },
            { cifra: String(salud.clientesAtendidos), texto: "clientes atendidos" },
            {
              cifra: salud.porcentajeNoHechas === null ? "—" : `${salud.porcentajeNoHechas} %`,
              texto: "visitas no hechas",
            },
            { cifra: euros(salud.hechoEuros), texto: `trabajos hechos (${euros(salud.aceptadoEuros)} aceptados)` },
          ].map((m) => (
            <div key={m.texto} className="tarjeta">
              <p className="text-2xl font-bold">{m.cifra}</p>
              <p className="text-sm text-slate-600">{m.texto}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500">Importes sin IVA.</p>
      </section>
    </>
  );
}
