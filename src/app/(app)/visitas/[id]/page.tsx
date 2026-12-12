import { notFound } from "next/navigation";
import { RANGOS, textoRango, type Parametro } from "@/lib/calidad-agua";
import { usuarioActual } from "@/lib/datos";

export const metadata = { title: "Visita" };

export default async function Visita({ params }: PageProps<"/visitas/[id]">) {
  const { id } = await params;
  const { supabase } = await usuarioActual();
  const { data: visita } = await supabase
    .from("visitas")
    .select("id, fecha, estado, piscinas(nombre, uso, clientes(nombre))")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      fecha: string;
      estado: string;
      piscinas: { nombre: string; uso: string; clientes: { nombre: string } | null } | null;
    }>();
  if (!visita) notFound();

  const parametros: Parametro[] = ["cloro_libre", "ph", "cloro_combinado", "temperatura", "turbidez"];

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">{visita.piscinas?.clientes?.nombre}</h1>
        <p className="text-slate-600">{visita.piscinas?.nombre}</p>
      </div>
      <div className="tarjeta space-y-2">
        <p className="font-semibold">Registro de la visita</p>
        <p className="text-sm text-slate-600">
          El formulario de mediciones, tareas y fotos llega en la fase 1. Valores de referencia (RD 742/2013):
        </p>
        <ul className="text-sm">
          {parametros.map((p) => (
            <li key={p} className="flex justify-between border-t border-slate-100 py-1">
              <span>{RANGOS[p].etiqueta}</span>
              <span className="text-slate-600">{textoRango(p)}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
