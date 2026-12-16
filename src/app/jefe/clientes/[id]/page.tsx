import Link from "next/link";
import { Migas } from "@/components/migas";
import { notFound } from "next/navigation";
import { equipo, hoyEnEspana, jefeActual, serviciosEmpresa } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import { FRECUENCIAS, FRECUENCIAS_INVIERNO, textoPlan, type Frecuencia } from "@/lib/planes";
import { quitarPlan } from "@/app/(app)/clientes/acciones";
import { programarVisitaEquipo } from "../../acciones";
import { SITIOS } from "@/lib/servicios";
import { COLUMNAS_SITIO, SitioEnLista, type SitioResumen } from "@/components/descripcion-sitio";

export const metadata = { title: "Cliente" };

type Piscina = SitioResumen & { id: string };

export default async function FichaCliente({ params }: PageProps<"/jefe/clientes/[id]">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const [personas, { tipos }] = await Promise.all([equipo(supabase), serviciosEmpresa(supabase)]);
  const { data: cliente } = await supabase
    .from("clientes")
    .select(`id, nombre, tipo, email, telefono, direccion, municipio, notas, piscinas(${COLUMNAS_SITIO})`)
    .eq("id", id)
    .maybeSingle();
  if (!cliente) notFound();

  const piscinas = (cliente.piscinas ?? []) as Piscina[];

  // Visitas fijas de las piscinas del cliente (de cualquier técnico).
  const { data: planes } = piscinas.length
    ? await supabase
        .from("planes_visita")
        .select("*") // con * sigue funcionando sin la columna frecuencia_invierno (0014)
        .in("piscina_id", piscinas.map((p) => p.id))
        .eq("activo", true)
        .order("creado_en")
        .returns<{ id: string; piscina_id: string; frecuencia: Frecuencia; frecuencia_invierno?: string | null; hora: string | null; desde: string; tecnico_id: string | null }[]>()
    : { data: [] };
  const nombrePiscina = (pid: string) => piscinas.find((p) => p.id === pid)?.nombre ?? "";
  const direccion = [cliente.direccion, cliente.municipio].filter(Boolean).join(", ");

  return (
    <>
      <Migas items={[{ texto: "Clientes", href: "/jefe/clientes" }, { texto: cliente.nombre }]} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{cliente.nombre}</h1>
          <p className="capitalize text-slate-600">{cliente.tipo}</p>
        </div>
        <Link href={`/jefe/clientes/${cliente.id}/editar`} className="boton-secundario px-3 py-2 text-sm">
          ✏️ Editar
        </Link>
      </div>

      <div className="tarjeta space-y-1 text-sm">
        {direccion && (
          <p>
            📍{" "}
            <a className="text-marca underline" href={`https://maps.google.com/?q=${encodeURIComponent(direccion)}`}>
              {direccion}
            </a>
          </p>
        )}
        {cliente.telefono && (
          <p>
            📞 <a className="text-marca underline" href={`tel:${cliente.telefono}`}>{cliente.telefono}</a>
          </p>
        )}
        {cliente.email && <p>✉️ {cliente.email}</p>}
        {cliente.notas && <p className="pt-2 text-slate-600">{cliente.notas}</p>}
      </div>

      {piscinas[0] && (
        <Link href={`/jefe/trabajos/nuevo?piscina=${piscinas[0].id}`} className="boton-secundario w-full">
          🔧 Nuevo presupuesto para este cliente
        </Link>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{tipos.map((t) => SITIOS[t].plural).join(" y ")}</h2>
        <Link href={`/jefe/clientes/${cliente.id}/piscinas/nueva`} className="text-sm text-marca underline">
          + Añadir {tipos.map((t) => SITIOS[t].nombre.toLowerCase()).join(" o ")}
        </Link>
      </div>
      <ul className="space-y-2">
        {piscinas.map((p) => (
          <li key={p.id}>
            <Link href={`/jefe/clientes/${cliente.id}/piscinas/${p.id}`} className="tarjeta flex items-center justify-between gap-3">
            <SitioEnLista sitio={p} />
            <span className="text-sm text-marca">✏️</span>
            </Link>
          </li>
        ))}
      </ul>

      {planes && planes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Visitas fijas</h2>
          <ul className="space-y-2">
            {planes.map((plan) => (
              <li key={plan.id} className="tarjeta flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    🔁 {textoPlan(plan.frecuencia, plan.frecuencia_invierno)}
                    {plan.hora ? ` · ${horaCorta(plan.hora)}` : ""}
                  </p>
                  <p className="text-sm text-slate-600">
                    {piscinas.length > 1 ? `${nombrePiscina(plan.piscina_id)} · ` : ""}
                    desde el {formatear(plan.desde, { weekday: "long", day: "numeric", month: "short" })} · 👷{" "}
                    {personas.find((p) => p.id === plan.tecnico_id)?.nombre ?? "Sin asignar"}
                  </p>
                </div>
                <form action={quitarPlan}>
                  <input type="hidden" name="plan_id" value={plan.id} />
                  <input type="hidden" name="cliente_id" value={cliente.id} />
                  <details className="text-right">
                    <summary className="boton-secundario cursor-pointer list-none px-3 py-2 text-sm">Quitar</summary>
                    <button className="mt-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white">
                      Sí, quitar
                    </button>
                  </details>
                </form>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">
            Al quitarla se borran sus visitas pendientes de hoy en adelante. Las ya hechas se quedan.
          </p>
        </section>
      )}

      {piscinas.length > 0 && (
        <form action={programarVisitaEquipo} className="tarjeta space-y-3">
          <h2 className="text-lg font-semibold">Programar visita</h2>
          <input type="hidden" name="cliente_id" value={cliente.id} />
          {piscinas.length === 1 ? (
            <input type="hidden" name="piscina_id" value={piscinas[0].id} />
          ) : (
            <div>
              <label className="etiqueta" htmlFor="piscina_id">Dónde</label>
              <select className="campo" id="piscina_id" name="piscina_id">
                {piscinas.map((p) => (
                  <option key={p.id} value={p.id}>{SITIOS[p.servicio].icono} {p.nombre}</option>
                ))}
              </select>
            </div>
          )}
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
              <input className="campo" id="fecha" name="fecha" type="date" defaultValue={hoyEnEspana()} required />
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
          <div>
            <label className="etiqueta" htmlFor="frecuencia_invierno">En invierno (octubre a marzo)</label>
            <select className="campo" id="frecuencia_invierno" name="frecuencia_invierno" defaultValue="">
              <option value="">Igual que el resto del año</option>
              {Object.entries(FRECUENCIAS_INVIERNO).map(([valor, texto]) => (
                <option key={valor} value={valor}>{texto}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">Solo cuenta si se repite.</p>
          </div>
          <button className="boton w-full bg-slate-900">Programar</button>
        </form>
      )}
    </>
  );
}
