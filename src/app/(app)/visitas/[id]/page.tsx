import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonUbicacionPiscina } from "@/components/boton-ubicacion-piscina";
import { EstadoLocalVisita } from "@/components/estado-local-visita";
import { FormularioAccion } from "@/components/formulario-accion";
import { IconoFlecha, IconoMapa, IconoTelefono } from "@/components/iconos";
import { IncidenciasPiscina } from "@/components/incidencias-piscina";
import { ResumenVisita } from "@/components/resumen-visita";
import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { HistorialReciente } from "@/components/tecnico/historial-reciente";
import type { Parametro } from "@/lib/calidad-agua";
import { CHECKLIST_ESTANDAR } from "@/lib/checklist";
import { leerChecklist } from "@/lib/checklist-servidor";
import { usuarioActual } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import { iaConfigurada } from "@/lib/ia";
import { numeroEs } from "@/lib/lecturas";
import { trabajoDeVisita } from "@/lib/trabajos-servidor";
import { enlaceComoLlegar, ESTADOS, type EstadoVisita } from "@/lib/visitas";
import { reabrirVisita, reenviarInforme } from "./acciones";
import { FormularioVisita, type DatosFormulario } from "./formulario-visita";

export const metadata = { title: "Parada" };

type Visita = {
  id: string;
  empresa_id: string;
  fecha: string;
  hora: string | null;
  estado: EstadoVisita;
  notas: string | null;
  fin: string | null;
  tareas: string[];
  informe_enviado_en: string | null;
  piscinas: {
    id: string;
    cliente_id: string;
    nombre: string;
    direccion: string | null;
    volumen_m3: number | null;
    clientes: {
      nombre: string;
      email: string | null;
      direccion: string | null;
      municipio: string | null;
      telefono: string | null;
      notas: string | null;
    } | null;
  } | null;
  mediciones: (Partial<Record<Parametro, number | null>> & { transparencia_ok: boolean | null })[];
  productos_aplicados: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos_visita: { id: string; ruta: string; creado_en: string }[];
};

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

/** Una parada de la ruta: lo que el técnico ve y rellena en la piscina. */
export default async function PaginaParada({ params }: PageProps<"/visitas/[id]">) {
  const { id } = await params;
  const { supabase } = await usuarioActual();
  const { data: visita } = await supabase
    .from("visitas")
    .select(
      `id, empresa_id, fecha, hora, estado, notas, fin, tareas, informe_enviado_en,
       piscinas(id, nombre, direccion, volumen_m3, cliente_id, clientes(nombre, email, direccion, municipio, telefono, notas)),
       mediciones(*), productos_aplicados(producto, cantidad, unidad), fotos_visita(id, ruta, creado_en)`,
    )
    .eq("id", id)
    .maybeSingle<Visita>();
  if (!visita) notFound();

  // Enlaces temporales (1 hora) para ver las fotos del bucket privado.
  const fotosOrdenadas = [...visita.fotos_visita].sort((a, b) => a.creado_en.localeCompare(b.creado_en));
  const { data: firmadas } = fotosOrdenadas.length
    ? await supabase.storage.from("fotos").createSignedUrls(fotosOrdenadas.map((f) => f.ruta), 3600)
    : { data: [] };
  const fotos = fotosOrdenadas
    .map((f, i) => ({ id: f.id, url: firmadas?.[i]?.signedUrl ?? "" }))
    .filter((f) => f.url);

  const piscina = visita.piscinas;
  const c = piscina?.clientes;
  const [checklist, trabajo] = await Promise.all([
    piscina ? leerChecklist(supabase, piscina.id) : CHECKLIST_ESTANDAR,
    trabajoDeVisita(supabase, visita.id),
  ]);
  const medicion = visita.mediciones[0] ?? null;
  const direccion = piscina?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
  const subtitulo = [
    piscina?.nombre,
    formatear(visita.fecha, { weekday: "short", day: "numeric", month: "short" }),
    horaCorta(visita.hora),
  ]
    .filter(Boolean)
    .join(" · ");

  // Datos del cliente y la piscina, arriba de todo.
  const ficha = (
    <>
      <div className="grupo">
        {direccion && (
          <a href={enlaceComoLlegar(direccion)} target="_blank" rel="noreferrer" className="fila active:bg-slate-50">
            <IconoMapa className="h-6 w-6 shrink-0 text-marca" />
            <span className="flex-1 text-[15px]">{direccion}</span>
            <span className="text-sm font-semibold text-marca">Cómo llegar</span>
          </a>
        )}
        {c?.telefono && (
          <a href={`tel:${c.telefono}`} className="fila active:bg-slate-50">
            <IconoTelefono className="h-6 w-6 shrink-0 text-marca" />
            <span className="flex-1 text-[15px]">{c.telefono}</span>
            <span className="text-sm font-semibold text-marca">Llamar</span>
          </a>
        )}
        {piscina && (
          <Link href={`/clientes/${piscina.cliente_id}/piscinas/${piscina.id}`} className="fila active:bg-slate-50">
            <span className="flex-1">
              <span className="block text-[15px] font-medium">{piscina.nombre}</span>
              <span className="block text-xs text-slate-500">
                {piscina.volumen_m3 ? `${numeroEs(piscina.volumen_m3 * 1000)} litros` : "Ficha de la piscina"}
              </span>
            </span>
            <IconoFlecha className="h-5 w-5 text-slate-300" />
          </Link>
        )}
        {c?.notas && <p className="bg-amber-50 px-4 py-3 text-[15px] text-amber-900">{c.notas}</p>}
      </div>
      {piscina && (
        <div className="px-4 pt-2">
          <BotonUbicacionPiscina piscinaId={piscina.id} />
        </div>
      )}
      {trabajo && (
        <>
          <h2 className="titulo-seccion">Trabajo a hacer</h2>
          <div className="grupo border-l-4 border-violet-500 px-4 py-3">
            <p className="text-[17px] font-semibold">{trabajo.titulo}</p>
            {trabajo.descripcion && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{trabajo.descripcion}</p>}
          </div>
        </>
      )}
      <div className="px-4 pt-2">
        <EstadoLocalVisita id={visita.id} />
      </div>
      {piscina && (
        <HistorialReciente
          supabase={supabase}
          piscinaId={piscina.id}
          sinVisita={visita.id}
          enlaceTodo={`/clientes/${piscina.cliente_id}/piscinas/${piscina.id}`}
        />
      )}
    </>
  );

  if (visita.estado === "pendiente") {
    const datos: DatosFormulario = {
      id: visita.id,
      empresaId: visita.empresa_id,
      cliente: c?.nombre ?? "Parada",
      subtitulo,
      emailCliente: c?.email ?? null,
      informeEnviado: Boolean(visita.informe_enviado_en),
      notas: visita.notas,
      tareas: visita.tareas ?? [],
      checklist,
      medicion: medicion ?? {},
      productos: visita.productos_aplicados,
      fotos,
      ia: iaConfigurada,
    };
    return (
      <FormularioVisita
        datos={datos}
        arriba={ficha}
        abajo={
          piscina && (
            <div className="space-y-3 px-4 pt-4">
              <IncidenciasPiscina
                supabase={supabase}
                empresaId={visita.empresa_id}
                piscinaId={piscina.id}
                visitaId={visita.id}
              />
            </div>
          )
        }
      />
    );
  }

  const estado = ESTADOS[visita.estado];
  return (
    <>
      <BarraSuperior titulo={c?.nombre ?? "Parada"} subtitulo={subtitulo} atras={{ href: "/ruta", texto: "Ruta" }} />
      <main className="mx-auto w-full max-w-xl pb-6">
        <div className="flex items-center gap-2 px-4 pt-4">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${estado.clase}`}>
            {visita.estado === "no_realizada" ? "Saltada" : "Finalizada"}
          </span>
          {visita.fin && <span className="text-sm text-slate-500">a las {hora(visita.fin)}</span>}
        </div>
        {visita.notas && <p className="mx-4 mt-3 rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200">{visita.notas}</p>}
        {ficha}
        <div className="space-y-3 px-4 pt-4">
          <ResumenVisita
            medicion={medicion}
            tareas={visita.tareas ?? []}
            productos={visita.productos_aplicados}
            fotos={fotos}
          />
          {visita.estado === "hecha" && c?.email && (
            <section className="tarjeta space-y-2 text-sm">
              <p>
                {visita.informe_enviado_en
                  ? `Informe enviado a ${c.email} el ${new Date(visita.informe_enviado_en).toLocaleString("es-ES", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "Europe/Madrid",
                    })}`
                  : `Informe aún no enviado a ${c.email}`}
              </p>
              <FormularioAccion
                accion={reenviarInforme.bind(null, visita.id)}
                textoBoton={visita.informe_enviado_en ? "Reenviar informe" : "Enviar informe"}
              >
                {null}
              </FormularioAccion>
            </section>
          )}
          <form action={reabrirVisita} className="pt-2 text-center">
            <input type="hidden" name="id" value={visita.id} />
            <button className="text-sm font-semibold text-marca">Corregir esta parada</button>
          </form>
        </div>
      </main>
    </>
  );
}
