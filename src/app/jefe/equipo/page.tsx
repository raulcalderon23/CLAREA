import { headers } from "next/headers";
import { CompartirInvitacion } from "@/components/compartir-invitacion";
import { equipo, hoyEnEspana, jefeActual, serviciosEmpresa } from "@/lib/datos";
import { lunesDe, sumarDias } from "@/lib/fechas";
import { borrarInvitacion, cambiarRol, guardarCarne, invitar, quitarMiembro } from "../acciones";

export const metadata = { title: "Equipo" };

type Invitacion = { id: string; codigo: string; nombre: string | null; caduca_en: string; usada_en: string | null };

/** Quién está en el equipo e invitar a técnicos nuevos. */
export default async function Equipo() {
  const { supabase, perfil } = await jefeActual();
  const hoy = hoyEnEspana();
  const lunes = lunesDe(hoy);

  const [personas, { data: invitaciones, error: errorInv }, { data: semana }, { servicios }, { data: carnes }] = await Promise.all([
    equipo(supabase),
    supabase
      .from("invitaciones")
      .select("id, codigo, nombre, caduca_en, usada_en")
      .is("usada_en", null)
      .gt("caduca_en", new Date().toISOString())
      .order("creado_en", { ascending: false })
      .returns<Invitacion[]>(),
    supabase
      .from("visitas")
      .select("tecnico_id, estado")
      .gte("fecha", lunes)
      .lte("fecha", sumarDias(lunes, 6))
      .returns<{ tecnico_id: string | null; estado: string }[]>(),
    serviciosEmpresa(supabase),
    // Con "*" no falla si aún no existe la columna carne_fito (migración 0014).
    supabase.from("perfiles").select("*").returns<{ id: string; carne_fito?: string | null }[]>(),
  ]);
  const jardineria = servicios.includes("jardineria");
  const carneDe = (id: string) => carnes?.find((c) => c.id === id)?.carne_fito ?? "";

  const cabeceras = await headers();
  const origen = `${cabeceras.get("x-forwarded-proto") ?? "https"}://${cabeceras.get("host")}`;

  return (
    <>
      <h1 className="text-2xl font-bold">Equipo</h1>
      <ul className="space-y-2">
        {personas.map((p) => {
          const suyas = (semana ?? []).filter((v) => v.tecnico_id === p.id);
          const hechas = suyas.filter((v) => v.estado !== "pendiente").length;
          return (
            <li key={p.id} className="tarjeta space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {p.nombre}
                    {p.id === perfil.id ? " (tú)" : ""}
                  </p>
                  <p className="text-sm text-slate-600">{p.rol === "admin" ? "Gestión (ve y gestiona todo)" : "Técnico"}</p>
                </div>
                <p className="text-right text-sm text-slate-600">
                  Esta semana
                  <br />
                  <span className="font-semibold text-slate-900">
                    {hechas}/{suyas.length}
                  </span>{" "}
                  hechas
                </p>
              </div>
              {jardineria && (
                <form action={guardarCarne} className="flex items-center gap-2 text-sm">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="shrink-0 text-slate-600" htmlFor={`carne-${p.id}`}>
                    Carné fitosanitario
                  </label>
                  <input
                    className="campo min-w-0 flex-1 py-1"
                    id={`carne-${p.id}`}
                    name="carne_fito"
                    maxLength={40}
                    defaultValue={carneDe(p.id)}
                    placeholder="Nº de carné"
                  />
                  <button className="boton-secundario px-3 py-1 text-sm">Guardar</button>
                </form>
              )}
              {p.id !== perfil.id && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-slate-500 underline">Gestionar</summary>
                  <div className="mt-2 space-y-3">
                    <form action={cambiarRol} className="flex gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="rol" value={p.rol === "admin" ? "tecnico" : "admin"} />
                      <button className="boton-secundario w-full py-2 text-sm">
                        {p.rol === "admin" ? "Quitar la app de gestión (solo técnico)" : "Dar acceso a la app de gestión"}
                      </button>
                    </form>
                    <details>
                      <summary className="cursor-pointer text-red-700 underline">Quitar del equipo</summary>
                      <p className="mt-1 text-slate-600">
                        Dejará de ver los datos de la empresa. Sus visitas pendientes y visitas fijas se quedan sin
                        técnico para repartirlas, y en el historial su nombre dejará de aparecer.
                      </p>
                      <form action={quitarMiembro} className="mt-2">
                        <input type="hidden" name="id" value={p.id} />
                        <button className="w-full rounded-lg bg-red-600 px-3 py-2 font-semibold text-white">
                          Sí, quitar a {p.nombre}
                        </button>
                      </form>
                    </details>
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ul>

      <section className="tarjeta space-y-3">
        <h2 className="text-lg font-semibold">➕ Invitar a un técnico</h2>
        <p className="text-sm text-slate-600">
          Se crea un enlace para mandarle por WhatsApp. Al abrirlo crea su cuenta y entra directamente en tu equipo.
          Cada enlace vale para una persona durante 14 días.
        </p>
        <form action={invitar} className="flex gap-2">
          <input className="campo flex-1" name="para" placeholder="Nombre (opcional)" aria-label="Nombre del técnico" />
          <button className="boton bg-slate-900">Crear enlace</button>
        </form>
      </section>

      {errorInv && (
        <p className="text-sm text-red-600">
          No se pudieron leer las invitaciones. ¿Falta pegar la migración 0007 en Supabase? ({errorInv.message})
        </p>
      )}

      {(invitaciones ?? []).length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Invitaciones pendientes</h2>
          {(invitaciones ?? []).map((inv) => {
            const enlace = `${origen}/unirse/${inv.codigo}`;
            return (
              <div key={inv.id} className="tarjeta space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{inv.nombre ?? "Sin nombre"}</p>
                    <p className="font-mono text-lg tracking-widest">{inv.codigo}</p>
                    <p className="text-xs text-slate-500">
                      Caduca el{" "}
                      {new Date(inv.caduca_en).toLocaleDateString("es-ES", {
                        day: "numeric",
                        month: "short",
                        timeZone: "Europe/Madrid",
                      })}
                    </p>
                  </div>
                  <form action={borrarInvitacion}>
                    <input type="hidden" name="id" value={inv.id} />
                    <button className="text-sm text-slate-500 underline">Anular</button>
                  </form>
                </div>
                <CompartirInvitacion enlace={enlace} codigo={inv.codigo} />
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
