import Link from "next/link";
import { BotonImprimir } from "@/components/boton-imprimir";
import { datosJardineria, hoyEnEspana, jefeActual } from "@/lib/datos";
import { cantidadTexto, COLUMNAS_TRATAMIENTO, type Tratamiento } from "@/lib/fitosanitarios";

export const metadata = { title: "Tratamientos fitosanitarios" };

type Fila = Tratamiento & {
  piscinas: { nombre: string; direccion: string | null; clientes: { nombre: string; direccion: string | null; municipio: string | null } | null } | null;
};

const dia = (iso: string) =>
  new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Madrid" });

/**
 * Registro de tratamientos fitosanitarios del año (RD 1311/2012), listo para
 * imprimir o guardar en PDF. Con ?jardin=… solo los de un jardín.
 */
export default async function Fitosanitarios({ searchParams }: PageProps<"/jefe/fitosanitarios">) {
  const { anio: pedido, jardin } = await searchParams;
  const { supabase, perfil } = await jefeActual();
  const actual = Number(hoyEnEspana().slice(0, 4));
  const anio = typeof pedido === "string" && /^\d{4}$/.test(pedido) ? Number(pedido) : actual;

  let consulta = supabase
    .from("tratamientos_fito")
    .select(
      `${COLUMNAS_TRATAMIENTO}, piscinas(nombre, direccion, clientes(nombre, direccion, municipio))`,
    )
    // Margen de un día por la diferencia horaria con UTC.
    .gte("aplicado_en", `${anio - 1}-12-31T00:00:00Z`)
    .lt("aplicado_en", `${anio + 1}-01-01T23:00:00Z`)
    .order("aplicado_en");
  if (typeof jardin === "string") consulta = consulta.eq("piscina_id", jardin);
  const [{ data, error }, empresa] = await Promise.all([consulta.returns<Fila[]>(), datosJardineria(supabase)]);
  const filas = (data ?? []).filter((t) => dia(t.aplicado_en).endsWith(String(anio)));
  const enlace = (a: number) => `?${new URLSearchParams({ anio: String(a), ...(typeof jardin === "string" ? { jardin } : {}) })}`;
  const lugar = (t: Fila) =>
    [t.piscinas?.clientes?.nombre, t.piscinas?.nombre, t.piscinas?.direccion || [t.piscinas?.clientes?.direccion, t.piscinas?.clientes?.municipio].filter(Boolean).join(", ")]
      .filter(Boolean)
      .join(" · ");

  return (
    <>
      <div className="space-y-3 print:hidden">
        <h1 className="text-2xl font-bold">☣️ Tratamientos fitosanitarios</h1>
        <div className="flex items-center justify-between gap-2">
          <Link href={enlace(anio - 1)} className="boton-secundario px-3 py-2" aria-label="Año anterior">‹</Link>
          <p className="font-semibold">{anio}</p>
          <Link href={enlace(anio + 1)} className="boton-secundario px-3 py-2" aria-label="Año siguiente">›</Link>
        </div>
        <p className="text-sm text-slate-600">
          Registro obligatorio de los tratamientos que hace tu equipo en jardines (RD 1311/2012). Se rellena solo cuando
          el técnico apunta un tratamiento al cerrar la visita. Guárdalo al menos 3 años.
        </p>
        {typeof jardin === "string" && (
          <Link href={`?anio=${anio}`} className="text-sm underline">Ver todos los jardines</Link>
        )}
        {!empresa.ropo && (
          <p className="tarjeta bg-amber-50 text-sm text-amber-900 ring-amber-300">
            Falta el nº ROPO de la empresa. <Link href="/jefe/ajustes" className="underline">Ponlo en Ajustes</Link>.
          </p>
        )}
        {error && (
          <p className="text-red-600">
            No se pudo cargar el registro. ¿Falta aplicar la migración 0014 en Supabase? ({error.message})
          </p>
        )}
        {!error && filas.length === 0 && <p className="tarjeta text-slate-600">No hay tratamientos apuntados en {anio}.</p>}
        {filas.length > 0 && <BotonImprimir />}
      </div>

      {filas.length > 0 && (
        <section className="space-y-2 print:text-[10px]">
          <div className="hidden print:block">
            <p className="text-base font-bold">Registro de tratamientos fitosanitarios · {anio}</p>
            <p>
              {perfil.empresas?.nombre}
              {empresa.ropo ? ` · Nº ROPO ${empresa.ropo}` : ""}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm print:min-w-0 print:text-[10px]">
              <thead>
                <tr className="border-b border-slate-300">
                  <th className="p-2">Fecha</th>
                  <th className="p-2">Lugar</th>
                  <th className="p-2">Producto · nº registro</th>
                  <th className="p-2">Plaga o motivo</th>
                  <th className="p-2">Dosis</th>
                  <th className="p-2">Cantidad</th>
                  <th className="p-2">m²</th>
                  <th className="p-2">Reentrada</th>
                  <th className="p-2">Aplicador · carné</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100 align-top">
                    <td className="p-2 whitespace-nowrap">{dia(t.aplicado_en)}</td>
                    <td className="p-2">{lugar(t)}</td>
                    <td className="p-2">
                      {t.producto}
                      {t.num_registro ? ` · ${t.num_registro}` : ""}
                    </td>
                    <td className="p-2">{t.plaga}</td>
                    <td className="p-2">{t.dosis}</td>
                    <td className="p-2 whitespace-nowrap">{cantidadTexto(t)}</td>
                    <td className="p-2">{t.superficie_m2 != null ? Number(t.superficie_m2).toLocaleString("es-ES") : ""}</td>
                    <td className="p-2">{t.plazo_reentrada_h != null ? `${t.plazo_reentrada_h} h` : ""}</td>
                    <td className="p-2">
                      {t.aplicador_nombre}
                      {t.carne_numero ? ` · ${t.carne_numero}` : (
                        <span className="text-amber-700 print:text-inherit"> · sin carné</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
