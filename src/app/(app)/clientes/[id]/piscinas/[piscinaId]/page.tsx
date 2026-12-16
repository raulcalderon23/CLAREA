import Link from "next/link";
import { notFound } from "next/navigation";
import { IncidenciasPiscina } from "@/components/incidencias-piscina";
import { Migas } from "@/components/migas";
import { usuarioActual } from "@/lib/datos";
import { RIEGOS, type Riego } from "@/lib/jardines";
import { SITIOS, tipoSitio } from "@/lib/servicios";

export const metadata = { title: "Ficha" };

/** Ficha de la piscina o el jardín para el técnico (solo ver; la edita gestión). */
export default async function Piscina({ params }: PageProps<"/clientes/[id]/piscinas/[piscinaId]">) {
  const { id, piscinaId } = await params;
  const { supabase, perfil } = await usuarioActual();
  const { data: piscina } = await supabase
    .from("piscinas")
    .select("nombre, servicio, uso, desinfeccion, volumen_m3, superficie_m2, setos_m, riego, direccion, cubierta, notas, clientes(nombre)")
    .eq("id", piscinaId)
    .eq("cliente_id", id)
    .maybeSingle<{
      nombre: string;
      servicio: string;
      superficie_m2: number | null;
      setos_m: number | null;
      riego: Riego | null;
      uso: string;
      desinfeccion: string;
      volumen_m3: number | null;
      direccion: string | null;
      cubierta: boolean;
      notas: string | null;
      clientes: { nombre: string } | null;
    }>();
  if (!piscina) notFound();

  const tipo = tipoSitio(piscina.servicio);
  const datos = (tipo === "jardin" ? [
    ["Césped", piscina.superficie_m2 ? `${piscina.superficie_m2.toLocaleString("es-ES")} m²` : null],
    ["Setos", piscina.setos_m ? `${piscina.setos_m.toLocaleString("es-ES")} m` : null],
    ["Riego", piscina.riego ? RIEGOS[piscina.riego] : null],
    ["Dirección", piscina.direccion],
  ] : [
    ["Uso", piscina.uso === "colectiva" ? "Colectivo (comunidad, hotel…)" : "Privada"],
    ["Desinfección", piscina.desinfeccion],
    ["Volumen", piscina.volumen_m3 ? `${piscina.volumen_m3.toLocaleString("es-ES")} m³` : null],
    ["Cubierta", piscina.cubierta ? "Sí" : "No"],
    ["Dirección", piscina.direccion],
  ]).filter(([, v]) => v) as [string, string][];

  return (
    <>
      <Migas
        items={[
          { texto: "Programa", href: "/programa/hoy" },
          { texto: piscina.clientes?.nombre ?? "Cliente", href: `/clientes/${id}` },
          { texto: piscina.nombre },
        ]}
      />
      <h1 className="text-2xl font-bold">
        {SITIOS[tipo].icono} {piscina.nombre}
      </h1>
      <dl className="tarjeta divide-y divide-slate-100 text-sm">
        {datos.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 py-2">
            <dt className="text-slate-600">{k}</dt>
            <dd className="text-right font-medium capitalize">{v}</dd>
          </div>
        ))}
      </dl>
      {piscina.notas && <p className="tarjeta text-sm text-slate-700">📝 {piscina.notas}</p>}
      {tipo === "piscina" && (
        <Link href={`/clientes/${id}/piscinas/${piscinaId}/registro`} className="boton-secundario w-full">
          📋 Registro sanitario (mediciones)
        </Link>
      )}
      <IncidenciasPiscina supabase={supabase} empresaId={perfil.empresa_id} piscinaId={piscinaId} />
      <p className="text-center text-xs text-slate-500">¿Algún dato está mal? Avisa en la oficina para que lo cambien.</p>
    </>
  );
}
