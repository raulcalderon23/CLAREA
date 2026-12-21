import Link from "next/link";
import { IconoBuscar } from "@/components/iconos";
import { jefeActual } from "@/lib/datos";

export const metadata = { title: "Clientes" };

type Fila = {
  id: string;
  nombre: string;
  tipo: string;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  municipio: string | null;
  piscinas: { count: number }[];
};

/** Lista de clientes en tabla, con buscador y activos/inactivos (como en Skimmer). */
export default async function Clientes({ searchParams }: PageProps<"/jefe/clientes">) {
  const { q, ver } = await searchParams;
  const busqueda = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const inactivos = ver === "inactivos";
  const { supabase } = await jefeActual();

  let consulta = supabase
    .from("clientes")
    .select("id, nombre, tipo, email, telefono, direccion, municipio, piscinas(count)")
    .eq("activo", !inactivos)
    .order("nombre")
    .limit(500);
  if (busqueda) {
    const patron = `%${busqueda.replace(/[%_,()]/g, " ")}%`;
    consulta = consulta.or(`nombre.ilike.${patron},direccion.ilike.${patron},municipio.ilike.${patron},telefono.ilike.${patron},email.ilike.${patron}`);
  }
  const { data, error } = await consulta.returns<Fila[]>();
  const clientes = data ?? [];
  const enlace = (v: string) => `/jefe/clientes?${new URLSearchParams({ ...(busqueda ? { q: busqueda } : {}), ...(v ? { ver: v } : {}) })}`;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <form className="flex min-w-60 flex-1 items-center gap-2 rounded-lg bg-white px-3 ring-1 ring-slate-200">
          <IconoBuscar className="h-5 w-5 text-slate-400" />
          {inactivos && <input type="hidden" name="ver" value="inactivos" />}
          <input
            type="search"
            name="q"
            defaultValue={busqueda}
            placeholder="Buscar por nombre, dirección, teléfono o email"
            className="w-full bg-transparent py-2.5 text-sm outline-none"
          />
        </form>
        <Link href="/jefe/clientes/importar" className="boton-secundario py-2 text-sm">
          Alta rápida
        </Link>
        <Link href="/jefe/clientes/nuevo" className="boton py-2 text-sm">
          + Nuevo cliente
        </Link>
      </div>

      <div className="flex gap-4 border-b border-slate-200 text-sm font-semibold">
        {[
          { v: "", texto: "Activos" },
          { v: "inactivos", texto: "Inactivos" },
        ].map((p) => (
          <Link
            key={p.v}
            href={enlace(p.v)}
            className={`-mb-px border-b-2 px-1 pb-2 ${(p.v === "inactivos") === inactivos ? "border-marca text-marca" : "border-transparent text-slate-500"}`}
          >
            {p.texto}
          </Link>
        ))}
        <span className="ml-auto pb-2 font-normal text-slate-500">{clientes.length} clientes</span>
      </div>

      {error && <p className="text-red-600">No se pudieron cargar los clientes: {error.message}</p>}
      {!error && clientes.length === 0 && (
        <div className="rounded-xl bg-white p-8 text-center text-slate-600 ring-1 ring-slate-200">
          {busqueda ? "Ningún cliente coincide con la búsqueda." : inactivos ? "No hay clientes inactivos." : "Aún no tienes clientes. Empieza añadiendo el primero."}
        </div>
      )}

      {clientes.length > 0 && (
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
          <table className="w-full text-sm">
            <thead className="hidden bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 md:table-header-group">
              <tr>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Dirección</th>
                <th className="px-4 py-3 font-semibold">Contacto</th>
                <th className="px-4 py-3 text-right font-semibold">Piscinas</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => {
                const n = c.piscinas[0]?.count ?? 0;
                return (
                  <tr key={c.id} className="block border-t border-slate-100 first:border-t-0 hover:bg-slate-50 md:table-row">
                    <td className="block px-4 pt-3 md:table-cell md:py-3">
                      <Link href={`/jefe/clientes/${c.id}`} className="font-semibold text-marca hover:underline">
                        {c.nombre}
                      </Link>
                      <span className="block text-xs capitalize text-slate-500">{c.tipo}</span>
                    </td>
                    <td className="block px-4 text-slate-700 md:table-cell md:py-3">
                      {[c.direccion, c.municipio].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="block px-4 text-slate-700 md:table-cell md:py-3">
                      {c.telefono && <span className="block">{c.telefono}</span>}
                      {c.email && <span className="block truncate text-slate-500">{c.email}</span>}
                      {!c.telefono && !c.email && "—"}
                    </td>
                    <td className="block px-4 pb-3 text-slate-700 md:table-cell md:py-3 md:text-right">
                      {n} <span className="md:hidden">{n === 1 ? "piscina" : "piscinas"}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
