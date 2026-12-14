import { headers } from "next/headers";
import Link from "next/link";
import { Migas } from "@/components/migas";
import { jefeActual } from "@/lib/datos";
import { borrarClave } from "./acciones";
import { NuevaClave } from "./nueva-clave";

export const metadata = { title: "Conectar con un asistente de IA" };

type Clave = { id: string; nombre: string; inicio: string; ultimo_uso: string | null; creado_en: string; perfiles: { nombre: string } | null };

const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

/** Conectar Clarea con Claude, ChatGPT u otro asistente (MCP). */
export default async function Conector() {
  const { supabase } = await jefeActual();
  const { data: claves, error } = await supabase
    .from("claves_mcp")
    .select("id, nombre, inicio, ultimo_uso, creado_en, perfiles(nombre)")
    .order("creado_en", { ascending: false })
    .returns<Clave[]>();
  const cabeceras = await headers();
  const origen = `${cabeceras.get("x-forwarded-proto") ?? "https"}://${cabeceras.get("host")}`;
  const activado = Boolean(process.env.SUPABASE_SECRET_KEY);

  return (
    <>
      <Migas items={[{ texto: "Equipo", href: "/jefe/equipo" }, { texto: "Asistente de IA" }]} />
      <h1 className="text-2xl font-bold">🤖 Conectar con un asistente de IA</h1>
      <p className="text-slate-700">
        Conecta Clarea con tu asistente (Claude, ChatGPT…) y pídele cosas con tus palabras: “¿qué visitas tiene Juan
        mañana?”, “pasa las del martes de Juan a Pedro”, “da de alta a la comunidad Las Palmeras con 2 piscinas”.
      </p>

      {!activado && (
        <p className="tarjeta bg-amber-50 text-sm ring-amber-300">
          ⚠️ El conector aún no está activado en el servidor: falta la variable <code>SUPABASE_SECRET_KEY</code> en
          Vercel. Puedes crear la clave igualmente; funcionará en cuanto se active.
        </p>
      )}

      <section className="tarjeta space-y-3">
        <h2 className="text-lg font-semibold">1. Crea una dirección de conexión</h2>
        <NuevaClave origen={origen} />
      </section>

      <section className="tarjeta space-y-2 text-sm">
        <h2 className="text-lg font-semibold">2. Añádela a tu asistente</h2>
        <p>
          <strong>Claude</strong> (web, escritorio o móvil): abre{" "}
          <a href="https://claude.ai/customize/connectors" className="underline" target="_blank" rel="noreferrer">
            Conectores
          </a>{" "}
          → Añadir → “Añadir conector personalizado”. Pega la dirección, ponle de nombre “Clarea”, pulsa Continuar y,
          si pregunta cómo iniciar sesión, elige “Sin inicio de sesión”. En el plan gratis se puede añadir uno.
        </p>
        <p>
          <strong>ChatGPT</strong>: activa el modo desarrollador en Ajustes y crea una aplicación/conector nuevo con
          esta dirección, sin autenticación (la clave ya va dentro de la dirección).
        </p>
        <p>
          <strong>Claude Code u otros</strong>: <code className="break-all">claude mcp add --transport http clarea &lt;dirección&gt;</code>
        </p>
        <p className="text-slate-600">
          El asistente puede ver la agenda, los clientes, el equipo y el registro sanitario, y también asignar o
          mover visitas, programarlas y dar de alta clientes. No puede borrar nada.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Conexiones creadas</h2>
        {error && <p className="text-sm text-red-600">No se pudieron leer. ¿Falta pegar la migración 0009? ({error.message})</p>}
        {(claves ?? []).length === 0 && !error && <p className="text-sm text-slate-600">Aún no hay ninguna.</p>}
        {(claves ?? []).map((c) => (
          <div key={c.id} className="tarjeta flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{c.nombre}</p>
              <p className="text-xs text-slate-500">
                <span className="font-mono">{c.inicio}…</span> · de {c.perfiles?.nombre ?? "?"} ·{" "}
                {c.ultimo_uso ? `usada ${fechaCorta(c.ultimo_uso)}` : "sin usar"}
              </p>
            </div>
            <form action={borrarClave}>
              <input type="hidden" name="id" value={c.id} />
              <button className="text-sm text-red-700 underline">Desconectar</button>
            </form>
          </div>
        ))}
        <p className="text-xs text-slate-500">
          Al desconectar, esa dirección deja de funcionar al momento. También deja de funcionar si quien la creó deja de
          tener la app de gestión. Más información en la <Link href="/legal/privacidad" className="underline">política de privacidad</Link>.
        </p>
      </section>
    </>
  );
}
