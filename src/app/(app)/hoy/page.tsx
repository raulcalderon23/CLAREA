import { TarjetaVisita } from "@/components/tarjeta-visita";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { formatear } from "@/lib/fechas";
import { COLUMNAS_VISITA_LISTA, type VisitaLista } from "@/lib/visitas";

export const metadata = { title: "Ruta de hoy" };

export default async function Hoy() {
  const { supabase, perfil } = await usuarioActual();
  const hoy = hoyEnEspana();
  const esJefe = perfil.rol === "admin";

  let consulta = supabase.from("visitas").select(COLUMNAS_VISITA_LISTA).eq("fecha", hoy).order("hora", { nullsFirst: false }).order("orden");
  // Un técnico ve solo su ruta; el jefe ve la de todos.
  if (!esJefe) consulta = consulta.eq("tecnico_id", perfil.id);
  const { data: visitas, error } = await consulta.returns<VisitaLista[]>();

  const hechas = visitas?.filter((v) => v.estado !== "pendiente").length ?? 0;

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">Ruta de hoy</h1>
        <p className="capitalize text-slate-600">
          {formatear(hoy, { weekday: "long", day: "numeric", month: "long" })} · {hechas}/{visitas?.length ?? 0}{" "}
          terminadas
        </p>
      </div>

      {error && <p className="text-red-600">No se pudo cargar la ruta: {error.message}</p>}

      {visitas?.length === 0 && (
        <div className="tarjeta text-center text-slate-600">
          No hay visitas para hoy. Puedes programarlas desde la ficha de cada cliente.
        </div>
      )}

      <ol className="space-y-3">
        {visitas?.map((v, i) => (
          <li key={v.id}>
            <TarjetaVisita visita={v} numero={i + 1} mostrarTecnico={esJefe} />
          </li>
        ))}
      </ol>
    </>
  );
}
