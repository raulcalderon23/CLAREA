import Link from "next/link";
import { notFound } from "next/navigation";
import { FormularioAccion } from "@/components/formulario-accion";
import { Migas } from "@/components/migas";
import { COLUMNAS_CONTACTO, enlaceWhatsApp, ESTADOS_CRM, ORIGENES, TIPOS_NOTA, type ContactoCrm, type TipoNota } from "@/lib/crm";
import { hoyEnEspana, jefeActual } from "@/lib/datos";
import { formatear, sumarDias } from "@/lib/fechas";
import { anadirNota, borrarContacto, cambiarEstado, convertirEnCliente, editarContacto, guardarProxima } from "../acciones";
import { CamposContacto } from "../campos-contacto";

export const metadata = { title: "Contacto" };

type Nota = { id: string; tipo: TipoNota; texto: string; creado_en: string; perfiles: { nombre: string } | null };

/** Ficha de un contacto del CRM: estado, próximo paso e historial. */
export default async function FichaContacto({ params }: PageProps<"/jefe/crm/[id]">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const hoy = hoyEnEspana();
  const [{ data: c }, { data: notas }] = await Promise.all([
    supabase.from("crm_contactos").select(COLUMNAS_CONTACTO).eq("id", id).maybeSingle<ContactoCrm>(),
    supabase
      .from("crm_notas")
      .select("id, tipo, texto, creado_en, perfiles(nombre)")
      .eq("contacto_id", id)
      .order("creado_en", { ascending: false })
      .returns<Nota[]>(),
  ]);
  if (!c) notFound();
  const whatsapp = enlaceWhatsApp(c.telefono);
  const atrasado = c.proxima_fecha && c.proxima_fecha < hoy;

  return (
    <>
      <Migas items={[{ texto: "CRM", href: "/jefe/crm" }, { texto: c.organizacion || c.nombre }]} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{c.organizacion || c.nombre}</h1>
          <p className="text-slate-600">
            {c.organizacion ? `${c.nombre} · ` : ""}
            {[c.municipio, c.piscinas ? `${c.piscinas} piscinas` : null].filter(Boolean).join(" · ")}
          </p>
          <p className="text-xs text-slate-500">
            {ORIGENES[c.origen]} · desde el {formatear(c.creado_en.slice(0, 10), { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-sm font-medium ${ESTADOS_CRM[c.estado].clase}`}>
          {ESTADOS_CRM[c.estado].texto}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {c.telefono ? (
          <a href={`tel:${c.telefono.replace(/\s/g, "")}`} className="boton-secundario py-2 text-center">📞 Llamar</a>
        ) : (
          <span className="boton-secundario py-2 text-center opacity-40">📞 Llamar</span>
        )}
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="boton-secundario py-2 text-center">💬 WhatsApp</a>
        ) : (
          <span className="boton-secundario py-2 text-center opacity-40">💬 WhatsApp</span>
        )}
        {c.email ? (
          <a href={`mailto:${c.email}`} className="boton-secundario py-2 text-center">✉️ Email</a>
        ) : (
          <span className="boton-secundario py-2 text-center opacity-40">✉️ Email</span>
        )}
      </div>

      <section className={`tarjeta space-y-2 ${atrasado ? "bg-red-50 ring-red-300" : ""}`}>
        <h2 className="font-semibold">📅 Próximo paso{atrasado ? " (atrasado)" : ""}</h2>
        <form action={guardarProxima} className="space-y-2">
          <input type="hidden" name="id" value={c.id} />
          <input
            className="campo"
            name="proxima_accion"
            defaultValue={c.proxima_accion ?? ""}
            placeholder="p. ej. Llamar para enseñar la demo"
            aria-label="Próximo paso"
            maxLength={300}
          />
          <div className="flex flex-wrap gap-2">
            <input className="campo w-auto flex-1" type="date" name="proxima_fecha" defaultValue={c.proxima_fecha ?? sumarDias(hoy, 1)} aria-label="Fecha" />
            <button className="boton bg-slate-900 px-4 py-2">Guardar</button>
            {(c.proxima_accion || c.proxima_fecha) && (
              <button name="hecho" value="1" className="boton-secundario px-4 py-2">✓ Hecho</button>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Estado</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(ESTADOS_CRM).map(([e, { texto, clase }]) => (
            <form key={e} action={cambiarEstado}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="estado" value={e} />
              <button
                disabled={c.estado === e}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${c.estado === e ? `${clase} ring-2 ring-slate-900` : "bg-white ring-1 ring-slate-200"}`}
              >
                {texto}
              </button>
            </form>
          ))}
        </div>
        {c.cliente_id ? (
          <Link href={`/jefe/clientes/${c.cliente_id}`} className="block text-sm underline">Ver su ficha de cliente →</Link>
        ) : (
          <form action={convertirEnCliente}>
            <input type="hidden" name="id" value={c.id} />
            <button className="boton w-full bg-emerald-700">🎉 Dar de alta como cliente</button>
          </form>
        )}
      </section>

      <section className="tarjeta space-y-3">
        <h2 className="font-semibold">Historial</h2>
        <form action={anadirNota} className="space-y-2">
          <input type="hidden" name="id" value={c.id} />
          <div className="flex gap-2">
            <select name="tipo" className="campo w-auto" aria-label="Tipo" defaultValue="llamada">
              {Object.entries(TIPOS_NOTA)
                .filter(([t]) => t !== "estado")
                .map(([t, texto]) => (
                  <option key={t} value={t}>{texto}</option>
                ))}
            </select>
            <button className="boton bg-slate-900 px-4 py-2">Apuntar</button>
          </div>
          <textarea name="texto" className="campo" rows={2} required maxLength={4000} placeholder="Qué habéis hablado…" aria-label="Nota" />
        </form>
        {(notas ?? []).length === 0 && <p className="text-sm text-slate-500">Aún no hay nada apuntado.</p>}
        <ul className="space-y-2">
          {(notas ?? []).map((n) => (
            <li key={n.id} className="border-l-2 border-slate-200 pl-3 text-sm">
              <p className="text-xs text-slate-500">
                {TIPOS_NOTA[n.tipo]} ·{" "}
                {new Date(n.creado_en).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}
                {n.perfiles ? ` · ${n.perfiles.nombre}` : ""}
              </p>
              <p className="whitespace-pre-wrap">{n.texto}</p>
            </li>
          ))}
        </ul>
        {c.notas && (
          <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-sm text-slate-700">
            <span className="text-xs text-slate-500">Notas de la ficha: </span>
            {c.notas}
          </p>
        )}
      </section>

      <details className="tarjeta">
        <summary className="cursor-pointer font-semibold">✏️ Editar datos</summary>
        <div className="mt-3">
          <FormularioAccion accion={editarContacto} textoBoton="Guardar cambios">
            <input type="hidden" name="id" value={c.id} />
            <CamposContacto c={c} />
          </FormularioAccion>
        </div>
      </details>

      <details className="text-sm">
        <summary className="cursor-pointer text-red-700 underline">Borrar contacto</summary>
        <form action={borrarContacto} className="mt-2">
          <input type="hidden" name="id" value={c.id} />
          <button className="w-full rounded-lg bg-red-600 px-3 py-2 font-semibold text-white">
            Sí, borrar el contacto y su historial
          </button>
        </form>
      </details>
    </>
  );
}
