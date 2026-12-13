import Link from "next/link";
import { notFound } from "next/navigation";
import { Migas } from "@/components/migas";
import { evaluar, RANGOS, type Parametro } from "@/lib/calidad-agua";
import { usuarioActual } from "@/lib/datos";
import { formatear, horaCorta } from "@/lib/fechas";
import { FormularioAccion } from "@/components/formulario-accion";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES, TAREAS_PISCINA } from "@/lib/piscinas";
import { ESTADOS, type EstadoVisita } from "@/lib/visitas";
import { BotonUbicacionPiscina } from "@/components/boton-ubicacion-piscina";
import { reabrirVisita, reenviarInforme, reprogramarVisita } from "./acciones";
import { EstadoLocalVisita } from "@/components/estado-local-visita";
import { FormularioVisita, type DatosFormulario } from "./formulario-visita";

export const metadata = { title: "Visita" };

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
  fotos_visita: { id: string; ruta: string; creado_en: string }[];
};

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

export default async function PaginaVisita({ params }: PageProps<"/visitas/[id]">) {
  const { id } = await params;
  const { supabase } = await usuarioActual();
  const { data: visita } = await supabase
    .from("visitas")
    .select(
      `id, empresa_id, fecha, hora, estado, notas, fin, tareas, informe_enviado_en,
       tecnico:perfiles(nombre),
       piscinas(id, nombre, direccion, cliente_id, clientes(nombre, email, direccion, municipio, telefono, notas)),
       mediciones(*), productos_aplicados(producto, cantidad, unidad), fotos_visita(id, ruta, creado_en)`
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
    medicion: medicion ?? {},
    productos: visita.productos_aplicados,
    fotos,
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
          {visita.piscinas?.nombre} · {formatear(visita.fecha, { weekday: "long", day: "numeric", month: "long" })}
          {visita.hora ? ` · ${horaCorta(visita.hora)}` : ""}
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
        {visita.piscinas?.id && (
          <div className="pt-2">
            <BotonUbicacionPiscina piscinaId={visita.piscinas.id} />
          </div>
        )}
      </div>

      <EstadoLocalVisita id={visita.id} />

      {visita.estado === "pendiente" ? (
        <>
          <FormularioVisita datos={datos} />
          <details className="tarjeta">
            <summary className="cursor-pointer font-semibold text-marca">🗓️ Cambiar día u hora</summary>
            <div className="pt-3">
              <FormularioAccion accion={reprogramarVisita.bind(null, visita.id)} textoBoton="Guardar día y hora">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="etiqueta" htmlFor="fecha">Día</label>
                    <input className="campo" id="fecha" name="fecha" type="date" defaultValue={visita.fecha} required />
                  </div>
                  <div>
                    <label className="etiqueta" htmlFor="hora">Hora</label>
                    <input className="campo" id="hora" name="hora" type="time" step={900} defaultValue={horaCorta(visita.hora) ?? ""} />
                  </div>
                </div>
              </FormularioAccion>
            </div>
          </details>
        </>
      ) : (
        <>
          <div className="tarjeta space-y-3">
            <p>
              <span className={`rounded-full px-2 py-1 text-sm font-medium ${estado.clase}`}>{estado.texto}</span>
              {visita.fin && <span className="ml-2 text-sm text-slate-500">a las {hora(visita.fin)}</span>}
            </p>
            {visita.notas && <p className="rounded-lg bg-slate-50 px-3 py-2">📝 {visita.notas}</p>}
          </div>

          {medicion && (
            <section className="tarjeta space-y-2">
              <h2 className="text-lg font-semibold">💧 Agua</h2>
              <ul className="text-sm">
                {[...MEDICIONES_PRINCIPALES, ...MEDICIONES_EXTRA]
                  .filter((p) => medicion[p] != null)
                  .map((p) => {
                    const fuera = evaluar(p, medicion[p]) === "fuera";
                    return (
                      <li key={p} className="flex justify-between border-t border-slate-100 py-2">
                        <span>{RANGOS[p].etiqueta}</span>
                        <span className={fuera ? "font-semibold text-red-600" : "font-semibold text-emerald-700"}>
                          {fuera ? "⚠ " : ""}
                          {Number(medicion[p]).toLocaleString("es-ES")} {RANGOS[p].unidad}
                        </span>
                      </li>
                    );
                  })}
                {medicion.transparencia_ok && (
                  <li className="flex justify-between border-t border-slate-100 py-2">
                    <span>Transparencia</span>
                    <span className="font-semibold text-emerald-700">Se ve el fondo</span>
                  </li>
                )}
              </ul>
            </section>
          )}

          {visita.tareas?.length > 0 && (
            <section className="tarjeta space-y-1">
              <h2 className="mb-1 text-lg font-semibold">✅ Tareas</h2>
              {TAREAS_PISCINA.filter((t) => visita.tareas.includes(t.id)).map((t) => (
                <p key={t.id} className="text-sm">✓ {t.texto}</p>
              ))}
            </section>
          )}

          {visita.productos_aplicados.length > 0 && (
            <section className="tarjeta space-y-1">
              <h2 className="mb-1 text-lg font-semibold">🧪 Productos</h2>
              {visita.productos_aplicados.map((p, i) => (
                <p key={i} className="text-sm">
                  {p.producto}
                  {p.cantidad != null ? ` · ${Number(p.cantidad).toLocaleString("es-ES")} ${p.unidad ?? ""}` : ""}
                </p>
              ))}
            </section>
          )}

          {fotos.length > 0 && (
            <section className="tarjeta space-y-2">
              <h2 className="text-lg font-semibold">📷 Fotos</h2>
              <div className="grid grid-cols-3 gap-2">
                {fotos.map((f) => (
                  <a key={f.id} href={f.url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.url} alt="Foto de la visita" className="aspect-square w-full rounded-lg object-cover" />
                  </a>
                ))}
              </div>
            </section>
          )}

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
