import Link from "next/link";
import { IconoCheck, IconoFlecha } from "@/components/iconos";
import { EstadoLocalVisita } from "@/components/estado-local-visita";
import { PrecargarRuta } from "@/components/precargar-ruta";
import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { esFechaValida, formatear, horaCorta, lunesDe, sumarDias } from "@/lib/fechas";
import { generarVisitas } from "@/lib/planes";
import { COLUMNAS_VISITA_LISTA, direccionVisita, type VisitaLista } from "@/lib/visitas";
import { moverVisita } from "./acciones";

export const metadata = { title: "Ruta" };

type Parada = VisitaLista & { trabajo_id: string | null };

const LETRAS = ["L", "M", "X", "J", "V", "S", "D"];

/**
 * Panel de ruta del técnico (el "Route Dashboard" de Skimmer): los días de
 * la semana arriba y las paradas del día elegido, en orden.
 */
export default async function Ruta({ searchParams }: PageProps<"/ruta">) {
  const { fecha: pedida, ordenar } = await searchParams;
  const { supabase, perfil } = await usuarioActual();
  const hoy = hoyEnEspana();
  await generarVisitas(supabase, hoy);
  const fecha = typeof pedida === "string" && esFechaValida(pedida) ? pedida : hoy;
  const lunes = lunesDe(fecha);
  const dias = LETRAS.map((_, i) => sumarDias(lunes, i));

  const { data, error } = await supabase
    .from("visitas")
    .select(`${COLUMNAS_VISITA_LISTA}, trabajo_id`)
    .gte("fecha", lunes)
    .lte("fecha", dias[6])
    .eq("tecnico_id", perfil.id)
    .order("hora", { nullsFirst: false })
    .order("orden")
    .order("creado_en")
    .returns<Parada[]>();
  const semana = data ?? [];
  const paradas = semana.filter((v) => v.fecha === fecha);
  const hechas = paradas.filter((v) => v.estado !== "pendiente").length;
  const ordenando = ordenar === "1" && paradas.length > 1;
  const enlace = (f: string) => (f === hoy ? "/ruta" : `/ruta?fecha=${f}`);

  return (
    <>
      <BarraSuperior
        titulo={fecha === hoy ? "Ruta de hoy" : formatear(fecha, { weekday: "long", day: "numeric", month: "long" })}
        subtitulo={perfil.nombre}
        derecha={
          paradas.length > 1 &&
          (ordenando ? (
            <Link href={enlace(fecha)} className="px-2 py-2 text-[15px] font-semibold">
              Listo
            </Link>
          ) : (
            <Link href={`/ruta?fecha=${fecha}&ordenar=1`} className="px-2 py-2 text-[15px] font-medium">
              Ordenar
            </Link>
          ))
        }
      />

      {/* Días de la semana */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-xl items-center px-1 py-2">
          <Link href={enlace(sumarDias(lunes, -7))} className="px-2 py-3 text-slate-400" aria-label="Semana anterior">
            ‹
          </Link>
          <ol className="grid flex-1 grid-cols-7 gap-1">
            {dias.map((d, i) => {
              const n = semana.filter((v) => v.fecha === d).length;
              const elegido = d === fecha;
              return (
                <li key={d}>
                  <Link
                    href={enlace(d)}
                    aria-current={elegido ? "date" : undefined}
                    className={`flex flex-col items-center rounded-xl py-1.5 ${
                      elegido ? "bg-marca text-white" : d === hoy ? "text-marca" : "text-slate-700"
                    }`}
                  >
                    <span className="text-[11px] font-semibold opacity-80">{LETRAS[i]}</span>
                    <span className="text-lg font-bold leading-tight">{Number(d.slice(8))}</span>
                    <span className={`text-[10px] font-semibold ${elegido ? "" : "text-slate-500"}`}>
                      {n > 0 ? n : "·"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link href={enlace(sumarDias(lunes, 7))} className="px-2 py-3 text-slate-400" aria-label="Semana siguiente">
            ›
          </Link>
        </div>
      </div>

      <main className="mx-auto w-full max-w-xl">
        {error && <p className="p-4 text-red-600">No se pudo cargar la ruta: {error.message}</p>}

        {paradas.length > 0 && (
          <div className="flex items-center gap-3 px-4 pb-1 pt-4">
            <p className="text-sm font-semibold text-slate-700">
              {hechas} de {paradas.length} paradas
            </p>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{ width: `${Math.round((hechas / paradas.length) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {paradas.length === 0 && !error && (
          <div className="px-6 py-16 text-center text-slate-500">
            <p className="text-lg font-semibold text-slate-700">Sin paradas este día</p>
            <p className="mt-1 text-sm">Las paradas las programa la oficina.</p>
          </div>
        )}

        {ordenando ? (
          <>
            <p className="px-4 pb-2 pt-3 text-sm text-slate-600">
              Sube o baja las paradas. Las que tienen hora van siempre por orden de hora.
            </p>
            <ol className="grupo">
              {paradas.map((v, i) => (
                <li key={v.id} className="fila">
                  <NumeroParada numero={i + 1} estado={v.estado} />
                  <p className="min-w-0 flex-1 truncate font-semibold">{v.piscinas?.clientes?.nombre}</p>
                  <form action={moverVisita} className="flex shrink-0 gap-1">
                    <input type="hidden" name="id" value={v.id} />
                    <input type="hidden" name="fecha" value={fecha} />
                    <button
                      name="direccion"
                      value="arriba"
                      disabled={i === 0 || paradas[i - 1].hora !== v.hora}
                      aria-label="Subir"
                      className="chip disabled:opacity-30"
                    >
                      ▲
                    </button>
                    <button
                      name="direccion"
                      value="abajo"
                      disabled={i === paradas.length - 1 || paradas[i + 1].hora !== v.hora}
                      aria-label="Bajar"
                      className="chip disabled:opacity-30"
                    >
                      ▼
                    </button>
                  </form>
                </li>
              ))}
            </ol>
          </>
        ) : (
          paradas.length > 0 && (
            <ol className="grupo mt-2">
              {paradas.map((v, i) => (
                <li key={v.id}>
                  <Link href={`/visitas/${v.id}`} className="fila active:bg-slate-50">
                    <NumeroParada numero={i + 1} estado={v.estado} />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[17px] font-semibold ${v.estado !== "pendiente" ? "text-slate-500" : ""}`}>
                        {v.piscinas?.clientes?.nombre}
                      </p>
                      <p className="truncate text-sm text-slate-500">{direccionVisita(v) || v.piscinas?.nombre}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5 empty:hidden">
                        {v.hora && <Etiqueta clase="bg-sky-100 text-sky-800">{horaCorta(v.hora)}</Etiqueta>}
                        {v.trabajo_id && <Etiqueta clase="bg-violet-100 text-violet-800">Trabajo</Etiqueta>}
                        {v.estado === "no_realizada" && <Etiqueta clase="bg-red-100 text-red-700">Saltada</Etiqueta>}
                      </div>
                      <EstadoLocalVisita id={v.id} />
                    </div>
                    <IconoFlecha className="h-5 w-5 shrink-0 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ol>
          )
        )}

        {fecha === hoy && paradas.length > 0 && hechas === paradas.length && (
          <p className="px-4 py-6 text-center font-semibold text-emerald-700">Ruta terminada. ¡Buen trabajo!</p>
        )}
      </main>

      {fecha === hoy && (
        <PrecargarRuta
          urls={["/ruta", "/clientes", "/trabajos", "/mas", "/guia", ...paradas.map((v) => `/visitas/${v.id}`)]}
        />
      )}
    </>
  );
}

function NumeroParada({ numero, estado }: { numero: number; estado: VisitaLista["estado"] }) {
  if (estado === "hecha")
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white" aria-label="Hecha">
        <IconoCheck className="h-5 w-5" />
      </span>
    );
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold ${
        estado === "no_realizada" ? "bg-red-100 text-red-700" : "bg-marca/10 text-marca"
      }`}
    >
      {numero}
    </span>
  );
}

function Etiqueta({ clase, children }: { clase: string; children: React.ReactNode }) {
  return <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${clase}`}>{children}</span>;
}
