import Link from "next/link";
import { TarjetaIncidencia } from "@/components/tarjeta-incidencia";
import { equipo, hoyEnEspana, jefeActual } from "@/lib/datos";
import { formatear, sumarDias } from "@/lib/fechas";
import { leerIncidencias } from "@/lib/incidencias-servidor";
import { esPeriodo, PERIODOS, sumarConsumo, type ProductoGastado } from "@/lib/material";

export const metadata = { title: "Material" };

type Fila = { producto: string; cantidad: number | null; unidad: string | null };

/** Lista de la compra: lo que piden los técnicos y lo que se ha gastado. */
export default async function Material({ searchParams }: PageProps<"/jefe/material">) {
  const { periodo: pedido, tecnico } = await searchParams;
  const periodo = esPeriodo(pedido) ? pedido : "semana";
  const tecnicoId = typeof tecnico === "string" && tecnico ? tecnico : null;
  const { supabase } = await jefeActual();
  const hasta = hoyEnEspana();
  const desde = sumarDias(hasta, -(PERIODOS[periodo].dias - 1));

  let consulta = supabase
    .from("productos_aplicados")
    .select("producto, cantidad, unidad, visitas!inner(tecnico_id, fecha, estado)")
    .gte("visitas.fecha", desde)
    .lte("visitas.fecha", hasta)
    .eq("visitas.estado", "hecha")
    .limit(5000);
  if (tecnicoId) consulta = consulta.eq("visitas.tecnico_id", tecnicoId);

  const [{ data, error }, personas, { incidencias }] = await Promise.all([
    consulta.returns<Fila[]>(),
    equipo(supabase),
    leerIncidencias(supabase, { estado: "abierta", limite: 100 }),
  ]);
  const productos: ProductoGastado[] = (data ?? []).map((f) => ({
    producto: f.producto,
    cantidad: f.cantidad === null ? null : Number(f.cantidad),
    unidad: f.unidad,
  }));
  const consumo = sumarConsumo(productos);
  const pedidos = incidencias.filter((i) => i.tipo === "material");
  const enlace = (cambios: Record<string, string | null>) => {
    const p = new URLSearchParams({ periodo, ...(tecnicoId ? { tecnico: tecnicoId } : {}) });
    for (const [k, v] of Object.entries(cambios)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    return `/jefe/material?${p}`;
  };

  return (
    <>
      <h1 className="text-2xl font-bold">📦 Material</h1>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Lo que piden los técnicos</h2>
        {pedidos.length === 0 ? (
          <p className="tarjeta text-sm text-slate-600">
            Nadie ha pedido material. Los técnicos lo piden con ⚠️ Avisar de un problema → 📦 Falta material.
          </p>
        ) : (
          <>
            {pedidos.map((i) => (
              <TarjetaIncidencia key={i.id} incidencia={i} enlaceCliente={(c) => `/jefe/clientes/${c}`} />
            ))}
            <Link href="/jefe/incidencias" className="block text-sm text-slate-700 underline">
              Marcarlos como resueltos en Incidencias
            </Link>
          </>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Gastado en las visitas</h2>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200 p-1 text-sm">
          {Object.entries(PERIODOS).map(([id, p]) => (
            <Link
              key={id}
              href={enlace({ periodo: id })}
              className={`rounded-lg py-2 text-center font-medium ${id === periodo ? "bg-white shadow-sm" : "text-slate-600"}`}
            >
              {p.texto}
            </Link>
          ))}
        </div>
        {personas.length > 1 && (
          <div className="flex flex-wrap gap-2 text-sm">
            {[{ id: "", nombre: "Todo el equipo" }, ...personas].map((p) => (
              <Link
                key={p.id || "todos"}
                href={enlace({ tecnico: p.id || null })}
                className={`rounded-full px-3 py-1 ${(tecnicoId ?? "") === p.id ? "bg-slate-900 text-white" : "bg-white ring-1 ring-slate-200"}`}
              >
                {p.nombre}
              </Link>
            ))}
          </div>
        )}
        <p className="text-sm text-slate-600">
          Del {formatear(desde, { day: "numeric", month: "short" })} al {formatear(hasta, { day: "numeric", month: "short" })}, en
          visitas hechas.
        </p>

        {error && <p className="text-sm text-red-600">No se pudo leer el material: {error.message}</p>}
        {!error && consumo.length === 0 && (
          <p className="tarjeta text-center text-slate-600">No se ha apuntado ningún producto en estos días.</p>
        )}
        {consumo.length > 0 && (
          <table className="tarjeta w-full text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Producto</th>
                <th className="pb-2 text-right font-medium">Total</th>
                <th className="pb-2 text-right font-medium">Visitas</th>
              </tr>
            </thead>
            <tbody>
              {consumo.map((f) => (
                <tr key={`${f.producto}|${f.unidad}`} className="border-t border-slate-100">
                  <td className="py-2 pr-2">{f.producto}</td>
                  <td className="py-2 text-right font-semibold">
                    {f.total.toLocaleString("es-ES", { maximumFractionDigits: 2 })} {f.unidad}
                  </td>
                  <td className="py-2 text-right text-slate-600">{f.visitas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
