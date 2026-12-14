import Link from "next/link";
import { notFound } from "next/navigation";
import { IncidenciasPiscina } from "@/components/incidencias-piscina";
import { Migas } from "@/components/migas";
import { usuarioActual } from "@/lib/datos";

export const metadata = { title: "Piscina" };

/** Ficha de la piscina para el técnico (solo ver; la edita el jefe). */
export default async function Piscina({ params }: PageProps<"/clientes/[id]/piscinas/[piscinaId]">) {
  const { id, piscinaId } = await params;
  const { supabase, perfil } = await usuarioActual();
  const { data: piscina } = await supabase
    .from("piscinas")
    .select("nombre, uso, desinfeccion, volumen_m3, direccion, cubierta, notas, clientes(nombre)")
    .eq("id", piscinaId)
    .eq("cliente_id", id)
    .maybeSingle<{
      nombre: string;
      uso: string;
      desinfeccion: string;
      volumen_m3: number | null;
      direccion: string | null;
      cubierta: boolean;
      notas: string | null;
      clientes: { nombre: string } | null;
    }>();
  if (!piscina) notFound();

  const datos = [
    ["Uso", piscina.uso === "colectiva" ? "Colectivo (comunidad, hotel…)" : "Privada"],
    ["Desinfección", piscina.desinfeccion],
    ["Volumen", piscina.volumen_m3 ? `${piscina.volumen_m3.toLocaleString("es-ES")} m³` : null],
    ["Cubierta", piscina.cubierta ? "Sí" : "No"],
    ["Dirección", piscina.direccion],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
      <Migas
        items={[
          { texto: "Programa", href: "/programa/hoy" },
          { texto: piscina.clientes?.nombre ?? "Cliente", href: `/clientes/${id}` },
          { texto: piscina.nombre },
        ]}
      />
      <h1 className="text-2xl font-bold">{piscina.nombre}</h1>
      <dl className="tarjeta divide-y divide-slate-100 text-sm">
        {datos.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 py-2">
            <dt className="text-slate-600">{k}</dt>
            <dd className="text-right font-medium capitalize">{v}</dd>
          </div>
        ))}
      </dl>
      {piscina.notas && <p className="tarjeta text-sm text-slate-700">📝 {piscina.notas}</p>}
      <Link href={`/clientes/${id}/piscinas/${piscinaId}/registro`} className="boton-secundario w-full">
        📋 Registro sanitario (mediciones)
      </Link>
      <IncidenciasPiscina supabase={supabase} empresaId={perfil.empresa_id} piscinaId={piscinaId} />
      <p className="text-center text-xs text-slate-500">¿Algún dato está mal? Avisa en la oficina para que lo cambien.</p>
    </>
  );
}
