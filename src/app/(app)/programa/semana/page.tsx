import Link from "next/link";
import { HorarioSemanal } from "@/components/horario-semanal";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { generarVisitas } from "@/lib/planes";
import { esFechaValida, formatear, lunesDe, sumarDias } from "@/lib/fechas";
import { COLUMNAS_VISITA_LISTA, type VisitaLista } from "@/lib/visitas";

export const metadata = { title: "Programa · semana" };

export default async function Semana({ searchParams }: PageProps<"/programa/semana">) {
  const { desde } = await searchParams;
  const { supabase, perfil } = await usuarioActual();
  const hoy = hoyEnEspana();
  await generarVisitas(supabase, hoy);
  const lunes = lunesDe(typeof desde === "string" && esFechaValida(desde) ? desde : hoy);
  const domingo = sumarDias(lunes, 6);

  const { data: visitas, error } = await supabase
    .from("visitas")
    .select(COLUMNAS_VISITA_LISTA)
    .gte("fecha", lunes)
    .lte("fecha", domingo)
    .eq("tecnico_id", perfil.id)
    .order("fecha")
    .order("hora", { nullsFirst: false })
    .order("orden")
    .order("creado_en")
    .returns<VisitaLista[]>();

  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const total = visitas?.length ?? 0;
  const terminadas = visitas?.filter((v) => v.estado !== "pendiente").length ?? 0;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Link href={`/programa/semana?desde=${sumarDias(lunes, -7)}`} className="boton-secundario px-3 py-2" aria-label="Semana anterior">
          ‹
        </Link>
        <div className="text-center">
          <h1 className="text-xl font-bold">
            {formatear(lunes, { day: "numeric", month: "short" })} – {formatear(domingo, { day: "numeric", month: "short" })}
          </h1>
          <p className="text-sm text-slate-600">
            {terminadas}/{total} visitas terminadas
          </p>
        </div>
        <Link href={`/programa/semana?desde=${sumarDias(lunes, 7)}`} className="boton-secundario px-3 py-2" aria-label="Semana siguiente">
          ›
        </Link>
      </div>
      {lunes !== lunesDe(hoy) && (
        <Link href="/programa/semana" className="block text-center text-sm text-marca underline">
          Volver a esta semana
        </Link>
      )}

      {error && <p className="text-red-600">No se pudo cargar la semana: {error.message}</p>}

      <HorarioSemanal
        dias={dias}
        hoy={hoy}
        visitas={visitas ?? []}
        enlaceVisita={(id) => `/visitas/${id}`}
        enlaceDia={(dia) => `/programa/hoy?fecha=${dia}`}
      />
      {total === 0 && !error && <p className="text-center text-sm text-slate-600">No tienes visitas esta semana.</p>}
    </>
  );
}
