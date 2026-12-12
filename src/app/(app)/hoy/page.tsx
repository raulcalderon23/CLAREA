import Link from "next/link";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";

export const metadata = { title: "Ruta de hoy" };

type VisitaRuta = {
  id: string;
  orden: number;
  estado: "pendiente" | "hecha" | "no_realizada";
  piscinas: {
    nombre: string;
    direccion: string | null;
    clientes: { nombre: string; direccion: string | null; municipio: string | null } | null;
  } | null;
};

const ESTADOS = {
  pendiente: { texto: "Pendiente", clase: "bg-amber-100 text-amber-800" },
  hecha: { texto: "Hecha", clase: "bg-emerald-100 text-emerald-800" },
  no_realizada: { texto: "No realizada", clase: "bg-slate-200 text-slate-700" },
};

export default async function Hoy() {
  const { supabase, perfil } = await usuarioActual();
  const hoy = hoyEnEspana();

  let consulta = supabase
    .from("visitas")
    .select("id, orden, estado, piscinas(nombre, direccion, clientes(nombre, direccion, municipio))")
    .eq("fecha", hoy)
    .order("orden");
  // Un técnico ve solo su ruta; el admin ve la de todos.
  if (perfil.rol === "tecnico") consulta = consulta.eq("tecnico_id", perfil.id);
  const { data: visitas, error } = await consulta.returns<VisitaRuta[]>();

  const fecha = new Date(hoy + "T12:00:00").toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const hechas = visitas?.filter((v) => v.estado === "hecha").length ?? 0;

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">Ruta de hoy</h1>
        <p className="capitalize text-slate-600">
          {fecha} · {hechas}/{visitas?.length ?? 0} hechas
        </p>
      </div>

      {error && <p className="text-red-600">No se pudo cargar la ruta: {error.message}</p>}

      {visitas?.length === 0 && (
        <div className="tarjeta text-center text-slate-600">
          No hay visitas para hoy. Puedes programarlas desde la ficha de cada cliente.
        </div>
      )}

      <ol className="space-y-3">
        {visitas?.map((v, i) => {
          const c = v.piscinas?.clientes;
          const direccion = v.piscinas?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
          const estado = ESTADOS[v.estado];
          return (
            <li key={v.id}>
              <Link href={`/visitas/${v.id}`} className="tarjeta flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marca/10 font-bold text-marca">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c?.nombre}</p>
                  <p className="truncate text-sm text-slate-600">
                    {v.piscinas?.nombre}
                    {direccion ? ` · ${direccion}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-medium ${estado.clase}`}>{estado.texto}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
