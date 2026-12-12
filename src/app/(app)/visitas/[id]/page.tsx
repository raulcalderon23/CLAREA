import { notFound } from "next/navigation";
import { usuarioActual } from "@/lib/datos";
import { formatear } from "@/lib/fechas";
import { ESTADOS, type EstadoVisita } from "@/lib/visitas";
import { cerrarVisita } from "./acciones";
import { CerrarVisita } from "./cerrar-visita";

export const metadata = { title: "Visita" };

type Visita = {
  id: string;
  fecha: string;
  estado: EstadoVisita;
  notas: string | null;
  fin: string | null;
  tecnico: { nombre: string } | null;
  piscinas: {
    nombre: string;
    direccion: string | null;
    clientes: { nombre: string; direccion: string | null; municipio: string | null; telefono: string | null; notas: string | null } | null;
  } | null;
};

export default async function PaginaVisita({ params }: PageProps<"/visitas/[id]">) {
  const { id } = await params;
  const { supabase } = await usuarioActual();
  const { data: visita } = await supabase
    .from("visitas")
    .select(
      "id, fecha, estado, notas, fin, tecnico:perfiles(nombre), piscinas(nombre, direccion, clientes(nombre, direccion, municipio, telefono, notas))"
    )
    .eq("id", id)
    .maybeSingle<Visita>();
  if (!visita) notFound();

  const c = visita.piscinas?.clientes;
  const direccion = visita.piscinas?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
  const estado = ESTADOS[visita.estado];

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">{c?.nombre}</h1>
        <p className="capitalize text-slate-600">
          {visita.piscinas?.nombre} · {formatear(visita.fecha, { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <p className="text-sm text-slate-500">👷 {visita.tecnico?.nombre ?? "Sin asignar"}</p>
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
        {c?.telefono && (
          <p>
            📞 <a className="text-marca underline" href={`tel:${c.telefono}`}>{c.telefono}</a>
          </p>
        )}
        {c?.notas && <p className="pt-1 text-slate-600">{c.notas}</p>}
      </div>

      {visita.estado === "pendiente" ? (
        <CerrarVisita id={visita.id} notas={visita.notas} />
      ) : (
        <div className="tarjeta space-y-3">
          <p>
            <span className={`rounded-full px-2 py-1 text-sm font-medium ${estado.clase}`}>{estado.texto}</span>
            {visita.fin && (
              <span className="ml-2 text-sm text-slate-500">
                a las{" "}
                {new Date(visita.fin).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}
              </span>
            )}
          </p>
          {visita.notas && <p className="rounded-lg bg-slate-50 px-3 py-2">📝 {visita.notas}</p>}
          <form
            action={async (form: FormData) => {
              "use server";
              await cerrarVisita(undefined, form);
            }}
          >
            <input type="hidden" name="id" value={visita.id} />
            <input type="hidden" name="notas" value={visita.notas ?? ""} />
            <button name="estado" value="pendiente" className="text-sm text-marca underline">
              Volver a pendiente para cambiarla
            </button>
          </form>
        </div>
      )}
    </>
  );
}
