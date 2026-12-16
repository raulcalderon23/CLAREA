import Link from "next/link";
import { jefeActual } from "@/lib/datos";
import { SITIOS, type TipoSitio } from "@/lib/servicios";

export const metadata = { title: "Clientes" };

export default async function Clientes() {
  const { supabase } = await jefeActual();
  const { data: clientes, error } = await supabase
    .from("clientes")
    .select("id, nombre, tipo, municipio, piscinas(servicio)")
    .eq("activo", true)
    .order("nombre")
    .returns<{ id: string; nombre: string; tipo: string; municipio: string | null; piscinas: { servicio: TipoSitio }[] }[]>();

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clientes</h1>
        <div className="flex gap-2">
          <Link href="/jefe/clientes/importar" className="boton-secundario py-2 text-slate-900 ring-slate-300">✨ Alta rápida</Link>
          <Link href="/jefe/clientes/nuevo" className="boton bg-slate-900 py-2">+ Nuevo</Link>
        </div>
      </div>

      {error && <p className="text-red-600">No se pudieron cargar los clientes: {error.message}</p>}
      {clientes?.length === 0 && (
        <div className="tarjeta text-center text-slate-600">Aún no tienes clientes. Empieza añadiendo el primero.</div>
      )}

      <ul className="space-y-2">
        {clientes?.map((c) => (
          <li key={c.id}>
            <Link href={`/jefe/clientes/${c.id}`} className="tarjeta flex items-center justify-between">
              <div>
                <p className="font-semibold">{c.nombre}</p>
                <p className="text-sm capitalize text-slate-600">
                  {c.tipo}
                  {c.municipio ? ` · ${c.municipio}` : ""}
                </p>
              </div>
              <span className="text-sm text-slate-500">
                {(["piscina", "jardin"] as const)
                  .map((t) => [t, c.piscinas.filter((p) => p.servicio === t).length] as const)
                  .filter(([, n]) => n > 0)
                  .map(([t, n]) => `${SITIOS[t].icono} ${n}`)
                  .join(" · ") || "—"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
