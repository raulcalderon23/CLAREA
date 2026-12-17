import { headers } from "next/headers";
import { Migas } from "@/components/migas";
import { CompartirInvitacion } from "@/components/compartir-invitacion";
import {
  mensajeAlta,
  piscinaDeSolicitud,
  telefonoNormalizado,
  TIPOS_CLIENTE,
  TRATAMIENTOS,
  type SolicitudAlta,
} from "@/lib/altas";
import { jefeActual } from "@/lib/datos";
import { aceptarAlta, crearEnlaceAlta, descartarAlta, desactivarEnlaceAlta } from "./acciones";

export const metadata = { title: "Altas de clientes" };

type Enlace = { id: string; codigo: string; servicio: string; creado_en: string };
type ClienteBreve = { id: string; nombre: string; telefono: string | null; email: string | null };

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date(iso));

/** Enlace para que los clientes se den de alta solos y bandeja para revisarlos. */
export default async function Altas() {
  const { supabase, perfil } = await jefeActual();
  const [{ data: enlaces, error }, { data: solicitudes }, { data: clientes }] = await Promise.all([
    supabase
      .from("enlaces_alta")
      .select("id, codigo, servicio, creado_en")
      .eq("activo", true)
      .eq("servicio", "piscina")
      .order("creado_en", { ascending: false })
      .returns<Enlace[]>(),
    supabase
      .from("solicitudes_alta")
      .select("*")
      .eq("estado", "pendiente")
      .order("creado_en", { ascending: false })
      .returns<SolicitudAlta[]>(),
    supabase.from("clientes").select("id, nombre, telefono, email").eq("activo", true).returns<ClienteBreve[]>(),
  ]);

  const cabeceras = await headers();
  const origen = `${cabeceras.get("x-forwarded-proto") ?? "https"}://${cabeceras.get("host")}`;
  const enlace = enlaces?.[0];
  const url = enlace ? `${origen}/alta/${enlace.codigo}` : null;
  const empresa = perfil.empresas?.nombre ?? "tu empresa de mantenimiento";

  /** Cliente que ya tienes con el mismo teléfono o email (para no duplicarlo). */
  const parecido = (s: SolicitudAlta) => {
    const tel = telefonoNormalizado(s.telefono);
    const mail = s.email?.toLowerCase();
    return (clientes ?? []).find(
      (c) => (tel.length >= 9 && telefonoNormalizado(c.telefono) === tel) || (!!mail && c.email?.toLowerCase() === mail)
    );
  };

  return (
    <>
      <Migas items={[{ texto: "Clientes", href: "/jefe/clientes" }, { texto: "Altas por enlace" }]} />
      <h1 className="text-2xl font-bold">Altas por enlace</h1>

      {error ? (
        <p className="tarjeta text-sm text-red-600">
          Falta pegar la migración 0016 en Supabase para usar los enlaces de alta. ({error.message})
        </p>
      ) : (
        <section className="tarjeta space-y-3">
          <h2 className="text-lg font-semibold">📨 Tu enlace para clientes</h2>
          <p className="text-sm text-slate-600">
            Mándalo por WhatsApp a tus clientes. Ellos rellenan sus datos y los de la piscina, y te llegan aquí para
            revisarlos. No entra nada en tu lista hasta que lo aceptas.
          </p>
          {url && enlace ? (
            <>
              <p className="break-all rounded-xl bg-slate-100 px-3 py-2 font-mono text-sm">{url}</p>
              <CompartirInvitacion enlace={url} mensaje={mensajeAlta(empresa, url)} />
              <details className="text-sm">
                <summary className="cursor-pointer text-slate-500 underline">Cambiar o quitar el enlace</summary>
                <p className="mt-1 text-slate-600">
                  Si el enlace ha llegado a quien no debía, crea uno nuevo: el anterior deja de funcionar.
                </p>
                <div className="mt-2 flex gap-2">
                  <form action={crearEnlaceAlta} className="flex-1">
                    <input type="hidden" name="nuevo" value="si" />
                    <button className="boton-secundario w-full py-2 text-sm">Crear uno nuevo</button>
                  </form>
                  <form action={desactivarEnlaceAlta} className="flex-1">
                    <input type="hidden" name="id" value={enlace.id} />
                    <button className="w-full rounded-xl px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-300">
                      Quitar enlace
                    </button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <form action={crearEnlaceAlta}>
              <button className="boton w-full bg-slate-900">Crear mi enlace</button>
            </form>
          )}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="font-semibold">Por revisar ({solicitudes?.length ?? 0})</h2>
        {(solicitudes ?? []).length === 0 && (
          <p className="tarjeta text-center text-sm text-slate-600">No hay altas nuevas.</p>
        )}
        {(solicitudes ?? []).map((s) => {
          const piscina = piscinaDeSolicitud(s);
          const igual = parecido(s);
          const tipo = TIPOS_CLIENTE.find((t) => t.valor === s.tipo)?.texto ?? s.tipo;
          const tratamiento = TRATAMIENTOS.find((t) => t.valor === s.detalles?.desinfeccion)?.texto;
          const filas: [string, string | null | undefined][] = [
            ["Tipo", tipo],
            ["Teléfono", s.telefono],
            ["Email", s.email],
            ["Dirección", [s.direccion, s.codigo_postal, s.municipio].filter(Boolean).join(", ")],
            ["Acceso", s.acceso],
            ["Horario", s.horario],
            ["Animales", s.detalles?.mascotas ? "Sí" : null],
            ["Volumen", piscina.volumen_m3 ? `${String(piscina.volumen_m3).replace(".", ",")} m³` : "No lo sabe"],
            ["Tratamiento", tratamiento],
            ["Interior / cubierta", s.detalles?.cubierta ? "Sí" : null],
            ["Comentarios", s.comentarios],
          ];
          return (
            <article key={s.id} className="tarjeta space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-lg font-semibold">{s.nombre}</p>
                <p className="shrink-0 text-xs text-slate-500">{fecha(s.creado_en)}</p>
              </div>
              <dl className="grid grid-cols-[8rem_1fr] gap-x-2 gap-y-1 text-sm">
                {filas
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="whitespace-pre-line break-words">{v}</dd>
                    </div>
                  ))}
              </dl>
              {piscina.notas && <p className="whitespace-pre-line text-xs text-slate-500">{piscina.notas}</p>}

              {igual && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
                  Ya tienes un cliente con este teléfono o email: <strong>{igual.nombre}</strong>.
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <form action={aceptarAlta} className="flex-1">
                  <input type="hidden" name="id" value={s.id} />
                  <button className="boton w-full bg-slate-900">✓ Dar de alta</button>
                </form>
                {igual && (
                  <form action={aceptarAlta} className="flex-1">
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="cliente_existente" value={igual.id} />
                    <button className="boton-secundario w-full text-slate-900 ring-slate-300">
                      Añadir piscina a {igual.nombre}
                    </button>
                  </form>
                )}
                <form action={descartarAlta}>
                  <input type="hidden" name="id" value={s.id} />
                  <button className="w-full rounded-xl px-4 py-3 font-semibold text-slate-500 ring-1 ring-slate-300">
                    Descartar
                  </button>
                </form>
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}
