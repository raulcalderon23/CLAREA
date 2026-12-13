import Link from "next/link";
import { PrecargarRuta } from "@/components/precargar-ruta";
import { TarjetaVisita } from "@/components/tarjeta-visita";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { generarVisitas } from "@/lib/planes";
import { esFechaValida, formatear, sumarDias } from "@/lib/fechas";
import { COLUMNAS_VISITA_LISTA, type VisitaLista } from "@/lib/visitas";

export const metadata = { title: "Programa · día" };

/** Ruta de un día (hoy por defecto) del técnico que ha entrado. */
export default async function Dia({ searchParams }: PageProps<"/programa/hoy">) {
  const { fecha: pedida } = await searchParams;
  const { supabase, perfil } = await usuarioActual();
  const hoy = hoyEnEspana();
  await generarVisitas(supabase, hoy);
  const fecha = typeof pedida === "string" && esFechaValida(pedida) ? pedida : hoy;
  const esHoy = fecha === hoy;

  const { data: visitas, error } = await supabase
    .from("visitas")
    .select(COLUMNAS_VISITA_LISTA)
    .eq("fecha", fecha)
    .eq("tecnico_id", perfil.id)
    .order("hora", { nullsFirst: false })
    .order("orden")
    .returns<VisitaLista[]>();

  const terminadas = visitas?.filter((v) => v.estado !== "pendiente").length ?? 0;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link href={`/programa/hoy?fecha=${sumarDias(fecha, -1)}`} className="boton-secundario px-3 py-2" aria-label="Día anterior">
          ‹
        </Link>
        <div className="text-center">
          <h1 className="text-xl font-bold capitalize">
            {esHoy ? "Hoy" : formatear(fecha, { weekday: "long" })}, {formatear(fecha, { day: "numeric", month: "long" })}
          </h1>
          <p className="text-sm text-slate-600">
            {terminadas}/{visitas?.length ?? 0} visitas terminadas
          </p>
        </div>
        <Link href={`/programa/hoy?fecha=${sumarDias(fecha, 1)}`} className="boton-secundario px-3 py-2" aria-label="Día siguiente">
          ›
        </Link>
      </div>
      {!esHoy && (
        <Link href="/programa/hoy" className="block text-center text-sm text-marca underline">
          Volver a hoy
        </Link>
      )}

      {esHoy && visitas && (
        <PrecargarRuta
          urls={["/programa/hoy", "/programa/semana", "/programa/mes", "/clientes", ...visitas.map((v) => `/visitas/${v.id}`)]}
        />
      )}

      {error && <p className="text-red-600">No se pudo cargar el programa: {error.message}</p>}

      {visitas?.length === 0 && (
        <div className="tarjeta text-center text-slate-600">
          No tienes visitas este día. Puedes programarlas desde la ficha de cada cliente.
        </div>
      )}

      <ol className="space-y-3">
        {visitas?.map((v, i) => (
          <li key={v.id}>
            <TarjetaVisita visita={v} numero={i + 1} />
          </li>
        ))}
      </ol>
    </>
  );
}
