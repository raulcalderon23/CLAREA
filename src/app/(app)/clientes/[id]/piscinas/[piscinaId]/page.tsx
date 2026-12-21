import Link from "next/link";
import { notFound } from "next/navigation";
import { IconoFlecha } from "@/components/iconos";
import { IncidenciasPiscina } from "@/components/incidencias-piscina";
import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { HistorialReciente } from "@/components/tecnico/historial-reciente";
import { usuarioActual } from "@/lib/datos";
import { formatear } from "@/lib/fechas";
import { numeroEs } from "@/lib/lecturas";
import { ESTADOS, type EstadoVisita } from "@/lib/visitas";

export const metadata = { title: "Piscina" };

/** Ficha de la piscina con su historial de servicio (solo ver; la edita la oficina). */
export default async function Piscina({ params }: PageProps<"/clientes/[id]/piscinas/[piscinaId]">) {
  const { id, piscinaId } = await params;
  const { supabase, perfil } = await usuarioActual();
  const { data: piscina } = await supabase
    .from("piscinas")
    .select("nombre, uso, desinfeccion, volumen_m3, direccion, cubierta, notas, clientes(nombre)")
    .eq("id", piscinaId)
    .eq("cliente_id", id)
    .maybeSingle<{
      nombre: string;
      uso: string;
      desinfeccion: string;
      volumen_m3: number | null;
      direccion: string | null;
      cubierta: boolean;
      notas: string | null;
      clientes: { nombre: string } | null;
    }>();
  if (!piscina) notFound();

  const { data: visitas } = await supabase
    .from("visitas")
    .select("id, fecha, estado, notas, tecnico:perfiles(nombre)")
    .eq("piscina_id", piscinaId)
    .neq("estado", "pendiente")
    .order("fecha", { ascending: false })
    .limit(30)
    .returns<{ id: string; fecha: string; estado: EstadoVisita; notas: string | null; tecnico: { nombre: string } | null }[]>();

  const datos = [
    ["Uso", piscina.uso === "colectiva" ? "Colectivo (comunidad, hotel…)" : "Privada"],
    ["Desinfección", piscina.desinfeccion],
    ["Volumen", piscina.volumen_m3 ? `${numeroEs(piscina.volumen_m3 * 1000)} litros` : null],
    ["Cubierta", piscina.cubierta ? "Sí" : "No"],
    ["Dirección", piscina.direccion],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
      <BarraSuperior
        titulo={piscina.nombre}
        subtitulo={piscina.clientes?.nombre}
        atras={{ href: `/clientes/${id}`, texto: "Cliente" }}
      />
      <main className="mx-auto w-full max-w-xl pb-6">
        <h2 className="titulo-seccion">Datos</h2>
        <dl className="grupo">
          {datos.map(([k, v]) => (
            <div key={k} className="fila justify-between">
              <dt className="text-slate-500">{k}</dt>
              <dd className="text-right font-medium capitalize">{v}</dd>
            </div>
          ))}
          {piscina.notas && <p className="bg-amber-50 px-4 py-3 text-[15px] text-amber-900">{piscina.notas}</p>}
        </dl>

        <HistorialReciente supabase={supabase} piscinaId={piscinaId} />

        <h2 className="titulo-seccion">Historial de servicio</h2>
        <ul className="grupo">
          {(visitas ?? []).map((v) => (
            <li key={v.id}>
              <Link href={`/visitas/${v.id}`} className="fila active:bg-slate-50">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium capitalize">
                    {formatear(v.fecha, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                  </span>
                  <span className="block truncate text-sm text-slate-500">
                    {v.tecnico?.nombre ?? "—"}
                    {v.notas ? ` · ${v.notas}` : ""}
                  </span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ESTADOS[v.estado].clase}`}>
                  {v.estado === "no_realizada" ? "Saltada" : "Hecha"}
                </span>
                <IconoFlecha className="h-5 w-5 text-slate-300" />
              </Link>
            </li>
          ))}
          {(visitas ?? []).length === 0 && <li className="fila text-slate-500">Aún no hay visitas hechas.</li>}
        </ul>

        <div className="grupo mt-5">
          <Link href={`/clientes/${id}/piscinas/${piscinaId}/registro`} className="fila active:bg-slate-50">
            <span className="flex-1 text-[15px] font-medium">Registro sanitario (para imprimir)</span>
            <IconoFlecha className="h-5 w-5 text-slate-300" />
          </Link>
        </div>

        <div className="space-y-3 px-4 pt-5">
          <IncidenciasPiscina supabase={supabase} empresaId={perfil.empresa_id} piscinaId={piscinaId} />
          <p className="text-center text-xs text-slate-500">¿Algún dato está mal? Avisa a la oficina para que lo cambien.</p>
        </div>
      </main>
    </>
  );
}
