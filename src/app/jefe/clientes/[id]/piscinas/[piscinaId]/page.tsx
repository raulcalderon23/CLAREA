import Link from "next/link";
import { notFound } from "next/navigation";
import { Migas } from "@/components/migas";
import { CamposPiscina } from "@/components/campos-piscina";
import { FormularioAccion } from "@/components/formulario-accion";
import { EditorChecklist } from "@/components/editor-checklist";
import { TarjetaIncidencia } from "@/components/tarjeta-incidencia";
import { leerIncidencias } from "@/lib/incidencias-servidor";
import { leerChecklist } from "@/lib/checklist-servidor";
import { jefeActual } from "@/lib/datos";
import { editarPiscina, guardarChecklist } from "../../../acciones";

export const metadata = { title: "Editar piscina" };

export default async function EditarPiscina({ params }: PageProps<"/jefe/clientes/[id]/piscinas/[piscinaId]">) {
  const { id, piscinaId } = await params;
  const { supabase } = await jefeActual();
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
  const [checklist, { incidencias }] = await Promise.all([
    leerChecklist(supabase, piscinaId),
    leerIncidencias(supabase, { piscinaId, estado: "abierta", limite: 10 }),
  ]);

  return (
    <>
      <Migas
        items={[
          { texto: "Clientes", href: "/jefe/clientes" },
          { texto: piscina.clientes?.nombre ?? "Cliente", href: `/jefe/clientes/${id}` },
          { texto: piscina.nombre },
        ]}
      />
      <Link href={`/jefe/clientes/${id}/piscinas/${piscinaId}/registro`} className="boton-secundario w-full">
        📋 Registro sanitario (mediciones)
      </Link>
      {incidencias.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">⚠️ Incidencias abiertas</h2>
          {incidencias.map((i) => (
            <TarjetaIncidencia key={i.id} incidencia={i} mostrarPiscina={false} />
          ))}
          <Link href="/jefe/incidencias" className="block text-sm text-slate-700 underline">
            Resolverlas en Incidencias
          </Link>
        </section>
      )}
      <h1 className="text-2xl font-bold">Editar piscina</h1>
      <FormularioAccion accion={editarPiscina.bind(null, piscinaId, id)} textoBoton="Guardar cambios">
        <CamposPiscina valores={piscina} completo />
      </FormularioAccion>
      <EditorChecklist inicial={checklist} accion={guardarChecklist.bind(null, piscinaId, id)} />
    </>
  );
}
