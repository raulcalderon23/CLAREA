import Link from "next/link";
import { notFound } from "next/navigation";
import { Migas } from "@/components/migas";
import type { Parametro } from "@/lib/calidad-agua";
import { checklistEstandar } from "@/lib/checklist";
import { carneFito, leerSitio, tratamientosDeVisita } from "@/lib/checklist-servidor";
import { SITIOS } from "@/lib/servicios";
import { trabajoDeVisita } from "@/lib/trabajos-servidor";
import { usuarioActual } from "@/lib/datos";
import { iaConfigurada } from "@/lib/ia";
import { duracionTexto, formatear, horaCorta, minutosEntre } from "@/lib/fechas";
import { FormularioAccion } from "@/components/formulario-accion";
import { ESTADOS, type EstadoVisita } from "@/lib/visitas";
import { BotonUbicacionPiscina } from "@/components/boton-ubicacion-piscina";
import { reabrirVisita, reenviarInforme } from "./acciones";
import { EstadoLocalVisita } from "@/components/estado-local-visita";
import { FormularioVisita, type DatosFormulario } from "./formulario-visita";
import { ResumenVisita } from "@/components/resumen-visita";
import { HistorialPiscina } from "@/components/historial-piscina";
import { enlaceComoLlegar } from "@/components/siguiente-parada";
import { IncidenciasPiscina } from "@/components/incidencias-piscina";

export const metadata = { title: "Visita" };

type Visita = {
  id: string;
  empresa_id: string;
  fecha: string;
  hora: string | null;
  estado: EstadoVisita;
  notas: string | null;
  fin: string | null;
  inicio: string | null;
  tareas: string[];
  informe_enviado_en: string | null;
  tecnico: { nombre: string } | null;
  piscinas: {
    id: string;
    cliente_id: string;
    nombre: string;
    direccion: string | null;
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
  fotos_visita: { id: string; ruta: string; creado_en: string; momento?: "antes" | "despues" | null }[];
};

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

export default async function PaginaVisita({ params }: PageProps<"/visitas/[id]">) {
  const { id } = await params;
  const { supabase, perfil } = await usuarioActual();
  const { data: visita } = await supabase
    .from("visitas")
    .select(
      `id, empresa_id, fecha, hora, estado, notas, inicio, fin, tareas, informe_enviado_en,
       tecnico:perfiles(nombre),
       piscinas(id, nombre, direccion, cliente_id, clientes(nombre, email, direccion, municipio, telefono, notas)),
       mediciones(*), productos_aplicados(producto, cantidad, unidad), fotos_visita(*)`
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
    .map((f, i) => ({ id: f.id, url: firmadas?.[i]?.signedUrl ?? "", momento: f.momento ?? null }))
    .filter((f) => f.url);

  const [{ tipo, checklist, superficie }, trabajo] = await Promise.all([
    visita.piscinas
      ? leerSitio(supabase, visita.piscinas.id)
      : Promise.resolve({ tipo: "piscina" as const, checklist: checklistEstandar(), superficie: null }),
    trabajoDeVisita(supabase, visita.id),
  ]);
  const [tratamientos, carne] =
    tipo === "jardin"
      ? await Promise.all([tratamientosDeVisita(supabase, visita.id), carneFito(supabase, perfil.id)])
      : [[], null];
  const medicion = visita.mediciones[0] ?? null;
  const c = visita.piscinas?.clientes;
  const direccion = visita.piscinas?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
  const estado = ESTADOS[visita.estado];

  const datos: DatosFormulario = {
    id: visita.id,
    empresaId: visita.empresa_id,
    emailCliente: c?.email ?? null,
    informeEnviado: Boolean(visita.informe_enviado_en),
    notas: visita.notas,
    tareas: visita.tareas ?? [],
    checklist,
    tipo,
    tratamientos: tratamientos.map((t) => ({
      producto: t.producto,
      num_registro: t.num_registro ?? "",
      plaga: t.plaga ?? "",
      dosis: t.dosis ?? "",
      cantidad: t.cantidad == null ? "" : String(t.cantidad).replace(".", ","),
      unidad: t.unidad ?? "l",
      superficie_m2: t.superficie_m2 == null ? "" : String(t.superficie_m2).replace(".", ","),
      plazo_reentrada_h: t.plazo_reentrada_h == null ? "" : String(t.plazo_reentrada_h),
    })),
    carneFito: carne,
    inicio: visita.inicio,
    superficie,
    medicion: medicion ?? {},
    productos: visita.productos_aplicados,
    fotos,
    ia: iaConfigurada,
  };

  return (
    <>
      <Migas
        items={[
          { texto: "Programa", href: "/programa/hoy" },
          {
            texto: formatear(visita.fecha, { weekday: "short", day: "numeric", month: "short" }),
            href: `/programa/hoy?fecha=${visita.fecha}`,
          },
          { texto: c?.nombre ?? "Visita" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-bold">
          <Link href={`/clientes/${visita.piscinas?.cliente_id}`}>{c?.nombre}</Link>
        </h1>
        <p className="capitalize text-slate-600">
          {SITIOS[tipo].icono} {visita.piscinas?.nombre} · {formatear(visita.fecha, { weekday: "long", day: "numeric", month: "long" })}
          {visita.hora ? ` · ${horaCorta(visita.hora)}` : ""}
        </p>
        <p className="text-sm text-slate-500">👷 {visita.tecnico?.nombre ?? "Sin asignar"}</p>
      </div>

      <div className="tarjeta space-y-3 text-sm">
        {direccion && <p className="text-slate-700">📍 {direccion}</p>}
        <div className="grid grid-cols-2 gap-2">
          {direccion && (
            <a className="boton-secundario py-2" href={enlaceComoLlegar(direccion)} target="_blank" rel="noreferrer">
              🧭 Cómo llegar
            </a>
          )}
          {c?.telefono && (
            <a className="boton-secundario py-2" href={`tel:${c.telefono}`}>
              📞 Llamar
            </a>
          )}
        </div>
        {c?.notas && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">📌 {c.notas}</p>}
        {visita.piscinas?.id && (
          <div className="pt-2">
            <BotonUbicacionPiscina piscinaId={visita.piscinas.id} />
          </div>
        )}
      </div>

      {trabajo && (
        <section className="tarjeta space-y-1 bg-sky-50 ring-sky-300">
          <p className="text-sm font-semibold text-sky-800">🔧 Trabajo a hacer</p>
          <p className="text-lg font-semibold">{trabajo.titulo}</p>
          {trabajo.descripcion && <p className="whitespace-pre-line text-sm">{trabajo.descripcion}</p>}
        </section>
      )}

      <EstadoLocalVisita id={visita.id} />

      {visita.piscinas?.id && (
        <HistorialPiscina supabase={supabase} piscinaId={visita.piscinas.id} sinVisita={visita.id} />
      )}

      {visita.piscinas?.id && (
        <IncidenciasPiscina
          supabase={supabase}
          empresaId={visita.empresa_id}
          piscinaId={visita.piscinas.id}
          visitaId={visita.id}
        />
      )}

      {visita.estado === "pendiente" ? (
        <>
          <FormularioVisita datos={datos} />
          <p className="text-center text-xs text-slate-500">
            ¿Hay que cambiar el día o la hora? Avisa en la oficina: se cambia desde la app de gestión.
          </p>
        </>
      ) : (
        <>
          <div className="tarjeta space-y-3">
            <p>
              <span className={`rounded-full px-2 py-1 text-sm font-medium ${estado.clase}`}>{estado.texto}</span>
              {visita.fin && (
                <span className="ml-2 text-sm text-slate-500">
                  a las {hora(visita.fin)}
                  {minutosEntre(visita.inicio, visita.fin) != null &&
                    ` · ${duracionTexto(minutosEntre(visita.inicio, visita.fin)!)}`}
                </span>
              )}
            </p>
            {visita.notas && <p className="rounded-lg bg-slate-50 px-3 py-2">📝 {visita.notas}</p>}
          </div>

          <ResumenVisita
            medicion={medicion}
            tareas={visita.tareas ?? []}
            productos={visita.productos_aplicados}
            tratamientos={tratamientos}
            fotos={fotos}
          />

          {visita.estado === "hecha" && c?.email && (
            <section className="tarjeta space-y-2 text-sm">
              <p>
                ✉️{" "}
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

          <form action={reabrirVisita} className="text-center">
            <input type="hidden" name="id" value={visita.id} />
            <button className="text-sm text-marca underline">
              Corregir esta visita
            </button>
          </form>
        </>
      )}
    </>
  );
}
