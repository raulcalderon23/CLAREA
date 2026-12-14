import Link from "next/link";
import { COLUMNAS_CONTACTO, ESTADOS_CRM, esEstadoCrm, type ContactoCrm } from "@/lib/crm";
import { hoyEnEspana, jefeActual } from "@/lib/datos";
import { formatear } from "@/lib/fechas";

export const metadata = { title: "CRM" };

/** CRM: clientes potenciales, en qué punto está cada uno y a quién toca llamar hoy. */
export default async function Crm({ searchParams }: PageProps<"/jefe/crm">) {
  const { estado: pedido, q } = await searchParams;
  const { supabase } = await jefeActual();
  const hoy = hoyEnEspana();
  const estado = esEstadoCrm(pedido) ? pedido : null;
  const busqueda = typeof q === "string" ? q.trim() : "";

  const { data, error } = await supabase
    .from("crm_contactos")
    .select(COLUMNAS_CONTACTO)
    .order("proxima_fecha", { nullsFirst: false })
    .order("creado_en", { ascending: false })
    .returns<ContactoCrm[]>();
  const todos = data ?? [];
  const norm = (s: string | null) => (s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const visibles = todos.filter(
    (c) =>
      (!estado || c.estado === estado) &&
      (!busqueda || [c.nombre, c.organizacion, c.municipio, c.telefono, c.email].some((x) => norm(x).includes(norm(busqueda)))),
  );
  const abiertos = (c: ContactoCrm) => c.estado !== "cliente" && c.estado !== "perdido";
  const paraHoy = todos.filter((c) => abiertos(c) && c.proxima_fecha && c.proxima_fecha <= hoy);
  const filtro = (e: string | null) => (e ? `?estado=${e}` : "?");

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">CRM</h1>
        <Link href="/jefe/crm/nuevo" className="boton bg-slate-900 py-2">+ Contacto</Link>
      </div>

      {error && (
        <p className="tarjeta bg-amber-50 text-sm ring-amber-300">
          No se pudo abrir el CRM. ¿Falta pegar la migración 0010 en Supabase? ({error.message})
        </p>
      )}

      {paraHoy.length > 0 && !estado && !busqueda && (
        <section className="tarjeta space-y-2 bg-amber-50 ring-amber-300">
          <h2 className="font-semibold">📅 Para hoy ({paraHoy.length})</h2>
          <ul className="space-y-1">
            {paraHoy.map((c) => (
              <li key={c.id}>
                <Link href={`/jefe/crm/${c.id}`} className="flex justify-between gap-2 text-sm">
                  <span className="truncate">
                    <strong>{c.organizacion || c.nombre}</strong> · {c.proxima_accion ?? "Seguimiento"}
                  </span>
                  {c.proxima_fecha! < hoy && <span className="shrink-0 font-semibold text-red-700">atrasado</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-sm">
        <Link href={filtro(null)} className={`shrink-0 rounded-full px-3 py-1 ${!estado ? "bg-slate-900 text-white" : "bg-white ring-1 ring-slate-200"}`}>
          Todos {todos.length}
        </Link>
        {Object.entries(ESTADOS_CRM).map(([e, { texto }]) => (
          <Link
            key={e}
            href={filtro(e)}
            className={`shrink-0 rounded-full px-3 py-1 ${estado === e ? "bg-slate-900 text-white" : "bg-white ring-1 ring-slate-200"}`}
          >
            {texto} {todos.filter((c) => c.estado === e).length}
          </Link>
        ))}
      </div>

      <form className="flex gap-2">
        {estado && <input type="hidden" name="estado" value={estado} />}
        <input className="campo flex-1" name="q" defaultValue={busqueda} placeholder="Buscar por nombre, municipio, teléfono…" aria-label="Buscar" />
        <button className="boton-secundario px-4">Buscar</button>
      </form>

      {!error && visibles.length === 0 && (
        <p className="tarjeta text-center text-slate-600">
          {todos.length === 0
            ? "Aún no hay contactos. Añade a quien te haya pedido presupuesto o quieras captar."
            : "No hay contactos con ese filtro."}
        </p>
      )}

      <ul className="space-y-2">
        {visibles.map((c) => (
          <li key={c.id}>
            <Link href={`/jefe/crm/${c.id}`} className="tarjeta flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {c.organizacion || c.nombre}
                  {c.organizacion && <span className="font-normal text-slate-500"> · {c.nombre}</span>}
                </p>
                <p className="truncate text-sm text-slate-600">
                  {c.proxima_accion
                    ? `${c.proxima_fecha ? formatear(c.proxima_fecha, { day: "numeric", month: "short" }) + ": " : ""}${c.proxima_accion}`
                    : [c.municipio, c.origen === "web" ? "vino por la web" : null].filter(Boolean).join(" · ") || "Sin próximo paso"}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${ESTADOS_CRM[c.estado].clase}`}>
                {ESTADOS_CRM[c.estado].texto}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
