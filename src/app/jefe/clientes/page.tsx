import Link from "next/link";
import { jefeActual } from "@/lib/datos";

export const metadata = { title: "Clientes" };

export default async function Clientes() {
  const { supabase } = await jefeActual();
  const [{ data: clientes, error }, { count: altas }] = await Promise.all([
    supabase
      .from("clientes")
      .select("id, nombre, tipo, municipio, piscinas(count)")
      .eq("activo", true)
      .order("nombre")
      .returns<{ id: string; nombre: string; tipo: string; municipio: string | null; piscinas: { count: number }[] }[]>(),
    // Si aún no está la migración 0016, da error y simplemente no se cuenta.
    supabase.from("solicitudes_alta").select("id", { count: "exact", head: true }).eq("estado", "pendiente"),
  ]);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clientes</h1>
        <div className="flex gap-2">
          <Link href="/jefe/clientes/importar" className="boton-secundario py-2 text-slate-900 ring-slate-300">✨ Alta rápida</Link>
          <Link href="/jefe/clientes/nuevo" className="boton bg-slate-900 py-2">+ Nuevo</Link>
        </div>
      </div>

      <Link
        href="/jefe/clientes/altas"
        className={`tarjeta flex items-center justify-between gap-3 ${altas ? "ring-2 ring-marca" : ""}`}
      >
        <div>
          <p className="font-semibold">📨 Que se den de alta ellos</p>
          <p className="text-sm text-slate-600">Manda un enlace por WhatsApp y tus clientes rellenan sus datos.</p>
        </div>
        {altas ? (
          <span className="shrink-0 rounded-full bg-marca px-3 py-1 text-sm font-semibold text-white">
            {altas} {altas === 1 ? "nueva" : "nuevas"}
          </span>
        ) : (
          <span className="shrink-0 text-slate-400" aria-hidden>›</span>
        )}
      </Link>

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
                {c.piscinas[0]?.count ?? 0} {c.piscinas[0]?.count === 1 ? "piscina" : "piscinas"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
