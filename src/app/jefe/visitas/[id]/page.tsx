import Link from "next/link";
import { notFound } from "next/navigation";
import { Migas } from "@/components/migas";
import { ResumenVisita, type MedicionResumen } from "@/components/resumen-visita";
import { equipo, jefeActual } from "@/lib/datos";
import { tratamientosDeVisita } from "@/lib/checklist-servidor";
import { duracionTexto, formatear, horaCorta, minutosEntre } from "@/lib/fechas";
import { trabajoDeVisita } from "@/lib/trabajos-servidor";
import { ESTADOS, type EstadoVisita } from "@/lib/visitas";
import { asignarVisita } from "../../acciones";

export const metadata = { title: "Visita" };

type Visita = {
  id: string;
  fecha: string;
  hora: string | null;
  estado: EstadoVisita;
  notas: string | null;
  inicio: string | null;
  fin: string | null;
  tareas: string[];
  informe_enviado_en: string | null;
  tecnico_id: string | null;
  tecnico: { nombre: string } | null;
  piscinas: {
    id: string;
    cliente_id: string;
    nombre: string;
    direccion: string | null;
    minutos_previstos: number | null;
    clientes: { nombre: string; email: string | null; direccion: string | null; municipio: string | null; telefono: string | null } | null;
  } | null;
  mediciones: MedicionResumen[];
  productos_aplicados: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos_visita: { id: string; ruta: string; creado_en: string; momento?: "antes" | "despues" | null }[];
};

const horaDe = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

/** Visita vista por el jefe: qué se hizo y quién la hace. */
export default async function VisitaJefe({ params }: PageProps<"/jefe/visitas/[id]">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const [{ data: visita }, personas, trabajo] = await Promise.all([
    supabase
      .from("visitas")
      .select(
        `id, fecha, hora, estado, notas, inicio, fin, tareas, informe_enviado_en, tecnico_id,
         tecnico:perfiles(nombre),
         piscinas(id, nombre, direccion, minutos_previstos, cliente_id, clientes(nombre, email, direccion, municipio, telefono)),
         mediciones(*), productos_aplicados(producto, cantidad, unidad), fotos_visita(*)`,
      )
      .eq("id", id)
      .maybeSingle<Visita>(),
    equipo(supabase),
    trabajoDeVisita(supabase, id),
  ]);
  if (!visita) notFound();

  const fotosOrdenadas = [...visita.fotos_visita].sort((a, b) => a.creado_en.localeCompare(b.creado_en));
  const { data: firmadas } = fotosOrdenadas.length
    ? await supabase.storage.from("fotos").createSignedUrls(fotosOrdenadas.map((f) => f.ruta), 3600)
    : { data: [] };
  const fotos = fotosOrdenadas
    .map((f, i) => ({ id: f.id, url: firmadas?.[i]?.signedUrl ?? "", momento: f.momento ?? null }))
    .filter((f) => f.url);

  const tratamientos = visita.estado !== "pendiente" ? await tratamientosDeVisita(supabase, visita.id) : [];
  const c = visita.piscinas?.clientes;
  const direccion = visita.piscinas?.direccion || [c?.direccion, c?.municipio].filter(Boolean).join(", ");
  const estado = ESTADOS[visita.estado];

  return (
    <>
      <Migas
        items={[
          { texto: "Inicio", href: `/jefe?fecha=${visita.fecha}` },
          { texto: c?.nombre ?? "Visita" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-bold">{c?.nombre}</h1>
        <p className="capitalize text-slate-600">
          {visita.piscinas?.nombre} · {formatear(visita.fecha, { weekday: "long", day: "numeric", month: "long" })}
          {visita.hora ? ` · ${horaCorta(visita.hora)}` : ""}
        </p>
        {direccion && <p className="text-sm text-slate-500">📍 {direccion}</p>}
      </div>

      {trabajo && (
        <Link href={`/jefe/trabajos/${trabajo.id}`} className="tarjeta flex items-center justify-between bg-sky-50 ring-sky-300">
          <span>
            🔧 <strong>{trabajo.titulo}</strong>
          </span>
          <span aria-hidden>›</span>
        </Link>
      )}

      <div className="tarjeta space-y-3">
        <p>
          <span className={`rounded-full px-2 py-1 text-sm font-medium ${estado.clase}`}>{estado.texto}</span>
          {visita.fin && <span className="ml-2 text-sm text-slate-500">a las {horaDe(visita.fin)}</span>}
          <span className="ml-2 text-sm text-slate-500">👷 {visita.tecnico?.nombre ?? "Sin asignar"}</span>
        </p>
        {minutosEntre(visita.inicio, visita.fin) != null && (
          <p className="text-sm">
            ⏱️ Tiempo: <span className="font-semibold">{duracionTexto(minutosEntre(visita.inicio, visita.fin)!)}</span>
            {visita.piscinas?.minutos_previstos ? (
              <span
                className={
                  minutosEntre(visita.inicio, visita.fin)! > visita.piscinas.minutos_previstos * 1.2
                    ? " text-red-700"
                    : " text-slate-500"
                }
              >
                {" "}
                (previsto {duracionTexto(visita.piscinas.minutos_previstos)})
              </span>
            ) : null}
          </p>
        )}
        {visita.notas ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2">📝 {visita.notas}</p>
        ) : (
          visita.estado !== "pendiente" && <p className="text-sm text-slate-500">Sin nota del técnico.</p>
        )}
        {visita.estado === "hecha" && c?.email && (
          <p className="text-sm text-slate-600">
            ✉️ {visita.informe_enviado_en ? `Informe enviado a ${c.email}` : `Informe aún no enviado a ${c.email}`}
          </p>
        )}
      </div>

      {visita.estado !== "pendiente" && (
        <ResumenVisita
          tratamientos={tratamientos}
          medicion={visita.mediciones[0] ?? null}
          tareas={visita.tareas ?? []}
          productos={visita.productos_aplicados}
          fotos={fotos}
        />
      )}

      {visita.estado === "pendiente" && (
        <form action={asignarVisita} className="tarjeta space-y-3">
          <h2 className="text-lg font-semibold">Quién y cuándo</h2>
          <input type="hidden" name="id" value={visita.id} />
          <div>
            <label className="etiqueta" htmlFor="tecnico_id">Técnico</label>
            <select className="campo" id="tecnico_id" name="tecnico_id" defaultValue={visita.tecnico_id ?? ""}>
              <option value="">— Sin asignar —</option>
              {personas.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </div>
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
          <button className="boton w-full bg-slate-900">Guardar</button>
        </form>
      )}

      <Link href={`/jefe/clientes/${visita.piscinas?.cliente_id}`} className="block text-center text-sm text-slate-600 underline">
        Ver ficha del cliente
      </Link>
    </>
  );
}
