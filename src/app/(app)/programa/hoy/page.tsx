import Link from "next/link";
import { PrecargarRuta } from "@/components/precargar-ruta";
import { SiguienteParada } from "@/components/siguiente-parada";
import { TarjetaVisita } from "@/components/tarjeta-visita";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { generarVisitas } from "@/lib/planes";
import { esFechaValida, formatear, horaCorta, sumarDias } from "@/lib/fechas";
import { COLUMNAS_VISITA_LISTA, type VisitaLista } from "@/lib/visitas";
import { moverVisita } from "../acciones";

export const metadata = { title: "Programa · día" };

/** Ruta de un día (hoy por defecto) del técnico que ha entrado. */
export default async function Dia({ searchParams }: PageProps<"/programa/hoy">) {
  const { fecha: pedida, ordenar } = await searchParams;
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
    .order("creado_en")
    .returns<VisitaLista[]>();

  const ordenando = ordenar === "1" && (visitas?.length ?? 0) > 1;
  const enlaceDia = `/programa/hoy${esHoy ? "" : `?fecha=${fecha}`}`;
  const terminadas = visitas?.filter((v) => v.estado !== "pendiente").length ?? 0;
  const total = visitas?.length ?? 0;
  const siguiente = esHoy ? visitas?.find((v) => v.estado === "pendiente") : undefined;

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
            {terminadas} de {total} paradas
          </p>
        </div>
        <Link href={`/programa/hoy?fecha=${sumarDias(fecha, 1)}`} className="boton-secundario px-3 py-2" aria-label="Día siguiente">
          ›
        </Link>
      </div>
      {total > 0 && (
        <div className="h-2 overflow-hidden rounded-full bg-slate-200" aria-label={`${terminadas} de ${total} paradas hechas`}>
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round((terminadas / total) * 100)}%` }} />
        </div>
      )}
      {esHoy && total > 0 && terminadas === total && (
        <p className="tarjeta bg-emerald-50 text-center font-semibold text-emerald-800">🎉 Ruta terminada</p>
      )}
      {siguiente && !ordenando && <SiguienteParada visita={siguiente} numero={visitas!.indexOf(siguiente) + 1} />}
      {!esHoy && (
        <Link href="/programa/hoy" className="block text-center text-sm text-marca underline">
          Volver a hoy
        </Link>
      )}

      {esHoy && visitas && (
        <PrecargarRuta
          urls={["/programa/hoy", "/programa/semana", "/programa/mes", "/guia", ...visitas.map((v) => `/visitas/${v.id}`)]}
        />
      )}

      {error && <p className="text-red-600">No se pudo cargar el programa: {error.message}</p>}

      {visitas?.length === 0 && (
        <div className="tarjeta text-center text-slate-600">
          No tienes visitas este día. Las visitas se programan desde la app de gestión.
        </div>
      )}

      {visitas && visitas.length > 1 && (
        <div className="space-y-2">
          <div className="flex justify-end">
            {ordenando ? (
              <Link href={enlaceDia} className="boton px-4 py-2 text-sm">
                ✓ Listo
              </Link>
            ) : (
              <Link href={`/programa/hoy?fecha=${fecha}&ordenar=1`} className="text-sm text-marca underline">
                ↕ Cambiar el orden
              </Link>
            )}
          </div>
        </div>
      )}

      {ordenando && visitas ? (
        <>
          <p className="text-sm text-slate-600">
            Sube o baja las visitas. Las que tienen hora van siempre por orden de hora.
          </p>
          <ol className="space-y-2">
            {visitas.map((v, i) => {
              const puedeSubir = i > 0 && visitas[i - 1].hora === v.hora;
              const puedeBajar = i < visitas.length - 1 && visitas[i + 1].hora === v.hora;
              return (
                <li key={v.id} className="tarjeta flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marca/10 font-bold text-marca">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {v.hora && <span className="mr-2 text-marca">🕘 {horaCorta(v.hora)}</span>}
                      {v.piscinas?.clientes?.nombre}
                    </p>
                    <p className="truncate text-sm text-slate-600">{v.piscinas?.nombre}</p>
                  </div>
                  <form action={moverVisita} className="flex shrink-0 gap-1">
                    <input type="hidden" name="id" value={v.id} />
                    <input type="hidden" name="fecha" value={fecha} />
                    <button
                      name="direccion"
                      value="arriba"
                      disabled={!puedeSubir}
                      aria-label="Subir"
                      className="boton-secundario h-11 w-11 p-0 text-lg disabled:opacity-30"
                    >
                      ▲
                    </button>
                    <button
                      name="direccion"
                      value="abajo"
                      disabled={!puedeBajar}
                      aria-label="Bajar"
                      className="boton-secundario h-11 w-11 p-0 text-lg disabled:opacity-30"
                    >
                      ▼
                    </button>
                  </form>
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <ol className="space-y-3">
          {visitas?.map((v, i) =>
            v.id === siguiente?.id ? null : (
              <li key={v.id}>
                <TarjetaVisita visita={v} numero={i + 1} />
              </li>
            ),
          )}
        </ol>
      )}
    </>
  );
}
