import Link from "next/link";
import { IconoFlecha } from "@/components/iconos";
import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import { direccionVisita, type EstadoVisita } from "@/lib/visitas";

export const metadata = { title: "Trabajos" };

type Fila = {
  id: string;
  fecha: string;
  hora: string | null;
  estado: EstadoVisita;
  trabajos: { numero: number | null; titulo: string } | null;
  piscinas: {
    nombre: string;
    direccion: string | null;
    clientes: { nombre: string; direccion: string | null; municipio: string | null } | null;
  } | null;
};

const PESTANAS = [
  { id: "programados", texto: "Programados" },
  { id: "hechos", texto: "Hechos" },
] as const;

/** Trabajos puntuales (reparaciones, cambios de arena…) asignados al técnico. */
export default async function Trabajos({ searchParams }: PageProps<"/trabajos">) {
  const { ver } = await searchParams;
  const pestana = ver === "hechos" ? "hechos" : "programados";
  const { supabase, perfil } = await usuarioActual();
  const hoy = hoyEnEspana();

  let consulta = supabase
    .from("visitas")
    .select(
      "id, fecha, hora, estado, trabajos!visitas_trabajo_id_fkey(numero, titulo), piscinas(nombre, direccion, clientes(nombre, direccion, municipio))",
    )
    .eq("tecnico_id", perfil.id)
    .not("trabajo_id", "is", null);
  consulta =
    pestana === "programados"
      ? consulta.eq("estado", "pendiente").order("fecha").order("hora", { nullsFirst: false })
      : consulta.neq("estado", "pendiente").order("fecha", { ascending: false }).limit(50);
  const { data, error } = await consulta.returns<Fila[]>();
  const filas = data ?? [];

  return (
    <>
      <BarraSuperior titulo="Trabajos" />
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 border-b border-slate-200 bg-white px-4 py-2">
        <div className="mx-auto grid max-w-xl grid-cols-2 rounded-lg bg-slate-100 p-1">
          {PESTANAS.map((p) => (
            <Link
              key={p.id}
              href={p.id === "programados" ? "/trabajos" : "/trabajos?ver=hechos"}
              className={`rounded-md py-2 text-center text-sm font-semibold ${
                pestana === p.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              {p.texto}
            </Link>
          ))}
        </div>
      </div>
      <main className="mx-auto w-full max-w-xl pb-6">
        {error && <p className="p-4 text-red-600">No se pudieron cargar los trabajos: {error.message}</p>}
        {!error && filas.length === 0 && (
          <p className="px-6 py-16 text-center text-slate-500">
            {pestana === "programados" ? "No tienes trabajos programados." : "Aún no has hecho ningún trabajo."}
          </p>
        )}
        {filas.length > 0 && (
          <ul className="grupo mt-3">
            {filas.map((f) => (
              <li key={f.id}>
                <Link href={`/visitas/${f.id}`} className="fila active:bg-slate-50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-medium">
                      {f.trabajos?.numero ? `#${f.trabajos.numero} · ` : ""}
                      {f.trabajos?.titulo ?? "Trabajo"}
                    </span>
                    <span className="block truncate text-sm text-slate-500">
                      {f.piscinas?.clientes?.nombre}
                      {direccionVisita(f) ? ` · ${direccionVisita(f)}` : ""}
                    </span>
                    <span className={`block text-xs font-semibold capitalize ${f.fecha < hoy && f.estado === "pendiente" ? "text-red-600" : "text-slate-500"}`}>
                      {f.fecha === hoy ? "Hoy" : formatear(f.fecha, { weekday: "short", day: "numeric", month: "short" })}
                      {f.hora ? ` · ${horaCorta(f.hora)}` : ""}
                      {f.fecha < hoy && f.estado === "pendiente" ? " · atrasado" : ""}
                    </span>
                  </span>
                  <IconoFlecha className="h-5 w-5 shrink-0 text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
