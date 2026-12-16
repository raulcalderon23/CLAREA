import Link from "next/link";
import { BotonImprimir } from "@/components/boton-imprimir";
import {
  diaEnMadrid,
  fueraDeRango,
  mesVecino,
  SELECT_REGISTRO,
  TablaRegistro,
  type MedicionRegistro,
} from "@/components/tabla-registro";
import { hoyEnEspana, jefeActual } from "@/lib/datos";
import { formatear, sumarDias } from "@/lib/fechas";

export const metadata = { title: "Registro sanitario" };

type PiscinaR = {
  id: string;
  nombre: string;
  uso: string;
  desinfeccion: string;
  volumen_m3: number | null;
  direccion: string | null;
  cliente_id: string;
  clientes: { nombre: string; direccion: string | null; municipio: string | null } | null;
};

/**
 * Registro sanitario de TODAS las piscinas del mes: resumen para ver de un
 * vistazo qué piscinas no tienen controles o se salen de rango, y el libro
 * completo listo para imprimir (una piscina por página).
 */
export default async function RegistroGlobal({ searchParams }: PageProps<"/jefe/registro">) {
  const { mes: pedido, ver } = await searchParams;
  const { supabase, perfil } = await jefeActual();
  const hoy = hoyEnEspana();
  const mes = typeof pedido === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(pedido) ? pedido : hoy.slice(0, 7);
  const soloColectivas = ver !== "todas";
  const desde = `${mes}-01`;
  const hasta = `${mesVecino(mes, 1)}-01`;

  let consulta = supabase
    .from("piscinas")
    .select("id, nombre, uso, desinfeccion, volumen_m3, direccion, cliente_id, clientes!inner(nombre, direccion, municipio, activo)")
    .eq("activa", true)
    .eq("servicio", "piscina") // los jardines no llevan registro sanitario
    .eq("clientes.activo", true);
  if (soloColectivas) consulta = consulta.eq("uso", "colectiva");
  const [{ data: piscinas, error }, { data: mediciones }] = await Promise.all([
    consulta.returns<PiscinaR[]>(),
    // Margen de un día por la diferencia horaria (se filtra luego por día en España).
    supabase
      .from("mediciones")
      .select(`piscina_id, ${SELECT_REGISTRO}`)
      .gte("medido_en", `${sumarDias(desde, -1)}T00:00:00Z`)
      .lt("medido_en", `${sumarDias(hasta, 1)}T00:00:00Z`)
      .order("medido_en")
      .returns<(MedicionRegistro & { piscina_id: string })[]>(),
  ]);

  const delMes = (mediciones ?? []).filter((m) => diaEnMadrid(m.medido_en).startsWith(mes));
  const lista = (piscinas ?? [])
    .map((p) => {
      const filas = delMes.filter((m) => m.piscina_id === p.id);
      return { ...p, filas, fuera: filas.filter(fueraDeRango).length, ultimo: filas.at(-1)?.medido_en ?? null };
    })
    .sort(
      (a, b) =>
        Number(a.filas.length > 0) - Number(b.filas.length > 0) ||
        b.fuera - a.fuera ||
        `${a.clientes?.nombre} ${a.nombre}`.localeCompare(`${b.clientes?.nombre} ${b.nombre}`, "es"),
    );
  const sinControles = lista.filter((p) => p.filas.length === 0).length;
  const conAvisos = lista.filter((p) => p.fuera > 0).length;
  const enlace = (cambios: Record<string, string>) =>
    `?${new URLSearchParams({ mes, ...(soloColectivas ? {} : { ver: "todas" }), ...cambios })}`;

  return (
    <>
      <div className="space-y-3 print:hidden">
        <h1 className="text-2xl font-bold">Registro sanitario</h1>
        <div className="flex items-center justify-between gap-2">
          <Link href={enlace({ mes: mesVecino(mes, -1) })} className="boton-secundario px-3 py-2" aria-label="Mes anterior">
            ‹
          </Link>
          <p className="font-semibold capitalize">{formatear(desde, { month: "long", year: "numeric" })}</p>
          <Link href={enlace({ mes: mesVecino(mes, 1) })} className="boton-secundario px-3 py-2" aria-label="Mes siguiente">
            ›
          </Link>
        </div>
        <div className="flex gap-2 text-sm">
          <Link
            href={`?mes=${mes}`}
            className={`rounded-full px-3 py-1 ${soloColectivas ? "bg-slate-900 text-white" : "bg-slate-100"}`}
          >
            Uso colectivo
          </Link>
          <Link
            href={`?mes=${mes}&ver=todas`}
            className={`rounded-full px-3 py-1 ${!soloColectivas ? "bg-slate-900 text-white" : "bg-slate-100"}`}
          >
            Todas las piscinas
          </Link>
        </div>
        <p className="text-sm text-slate-600">
          {soloColectivas
            ? "Las piscinas de uso colectivo (comunidades, hoteles, gimnasios…) son las que deben llevar este registro según el RD 742/2013."
            : "Incluye también las piscinas privadas."}
        </p>

        {error && <p className="text-red-600">No se pudo cargar el registro: {error.message}</p>}

        {lista.length > 0 && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="tarjeta p-3">
              <p className="text-2xl font-bold">{lista.length}</p>
              <p className="text-xs text-slate-600">piscinas</p>
            </div>
            <div className={`tarjeta p-3 ${sinControles ? "bg-amber-50 ring-amber-300" : ""}`}>
              <p className="text-2xl font-bold">{sinControles}</p>
              <p className="text-xs text-slate-600">sin controles</p>
            </div>
            <div className={`tarjeta p-3 ${conAvisos ? "bg-red-50 ring-red-300" : ""}`}>
              <p className="text-2xl font-bold">{conAvisos}</p>
              <p className="text-xs text-slate-600">con valores ⚠</p>
            </div>
          </div>
        )}

        {lista.length === 0 && !error && (
          <p className="tarjeta text-slate-600">
            {soloColectivas
              ? "No hay piscinas marcadas como de uso colectivo. Puedes cambiarlo en la ficha de cada piscina o ver todas."
              : "Aún no hay piscinas."}
          </p>
        )}

        <ul className="space-y-2">
          {lista.map((p) => (
            <li key={p.id}>
              <Link
                href={`/jefe/clientes/${p.cliente_id}/piscinas/${p.id}/registro?mes=${mes}`}
                className="tarjeta flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {p.clientes?.nombre}
                    <span className="font-normal text-slate-500"> · {p.nombre}</span>
                  </p>
                  <p className="text-sm text-slate-600">
                    {p.ultimo
                      ? `Último: ${new Date(p.ultimo).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "Europe/Madrid" })}`
                      : "Sin controles este mes"}
                  </p>
                </div>
                <div className="shrink-0 text-right text-sm">
                  <p className={p.filas.length ? "font-semibold" : "font-semibold text-amber-700"}>
                    {p.filas.length} {p.filas.length === 1 ? "control" : "controles"}
                  </p>
                  {p.fuera > 0 && <p className="font-semibold text-red-600">{p.fuera} ⚠</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {lista.some((p) => p.filas.length) && (
          <p className="text-sm text-slate-600">
            “Imprimir” saca el libro de todas las piscinas con controles, una por página (o guárdalo como PDF).
          </p>
        )}
      </div>

      {/* Solo al imprimir: el libro completo, una piscina por página. */}
      <div className="hidden print:block">
        {lista
          .filter((p) => p.filas.length)
          .map((p) => {
            const cli = p.clientes;
            const direccion = p.direccion || [cli?.direccion, cli?.municipio].filter(Boolean).join(", ");
            return (
              <article key={p.id} className="break-after-page space-y-3">
                <header>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{perfil.empresas?.nombre}</p>
                  <h2 className="text-xl font-bold">Registro de controles del agua</h2>
                  <p className="text-sm">
                    <strong>{cli?.nombre}</strong> · {p.nombre}
                    {direccion ? ` · ${direccion}` : ""}
                  </p>
                  <p className="text-sm capitalize text-slate-600">
                    {formatear(desde, { month: "long", year: "numeric" })} · uso {p.uso} · {p.desinfeccion}
                    {p.volumen_m3 ? ` · ${p.volumen_m3} m³` : ""}
                  </p>
                </header>
                <TablaRegistro filas={p.filas} />
                <p className="text-xs text-slate-500">
                  Valores de referencia del Real Decreto 742/2013. ⚠ = fuera de rango. Generado con Clarea el{" "}
                  {formatear(hoy, { day: "numeric", month: "long", year: "numeric" })}.
                </p>
              </article>
            );
          })}
      </div>

      {lista.some((p) => p.filas.length) && <BotonImprimir />}
    </>
  );
}
