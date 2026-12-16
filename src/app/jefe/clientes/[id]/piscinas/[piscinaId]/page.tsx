import Link from "next/link";
import { notFound } from "next/navigation";
import { Migas } from "@/components/migas";
import { CamposPiscina } from "@/components/campos-piscina";
import { CamposJardin } from "@/components/campos-jardin";
import { FormularioAccion } from "@/components/formulario-accion";
import { EditorChecklist } from "@/components/editor-checklist";
import { TarjetaIncidencia } from "@/components/tarjeta-incidencia";
import { leerIncidencias } from "@/lib/incidencias-servidor";
import { checklistDeSitio, checklistEstandar } from "@/lib/checklist";
import { SITIOS, tipoSitio } from "@/lib/servicios";
import { jefeActual } from "@/lib/datos";
import { editarPiscina, guardarChecklist } from "../../../acciones";

export const metadata = { title: "Editar" };

export default async function EditarPiscina({ params }: PageProps<"/jefe/clientes/[id]/piscinas/[piscinaId]">) {
  const { id, piscinaId } = await params;
  const { supabase } = await jefeActual();
  const { data: piscina } = await supabase
    .from("piscinas")
    .select("nombre, servicio, uso, desinfeccion, volumen_m3, superficie_m2, setos_m, riego, minutos_previstos, direccion, cubierta, notas, checklist, clientes(nombre)")
    .eq("id", piscinaId)
    .eq("cliente_id", id)
    .maybeSingle<{
      nombre: string;
      servicio: string;
      uso: string;
      desinfeccion: string;
      volumen_m3: number | null;
      superficie_m2: number | null;
      setos_m: number | null;
      minutos_previstos: number | null;
      riego: string | null;
      checklist: unknown;
      direccion: string | null;
      cubierta: boolean;
      notas: string | null;
      clientes: { nombre: string } | null;
    }>();
  if (!piscina) notFound();
  const tipo = tipoSitio(piscina.servicio);
  const checklist = checklistDeSitio(piscina.checklist, tipo);
  const { incidencias } = await leerIncidencias(supabase, { piscinaId, estado: "abierta", limite: 10 });

  return (
    <>
      <Migas
        items={[
          { texto: "Clientes", href: "/jefe/clientes" },
          { texto: piscina.clientes?.nombre ?? "Cliente", href: `/jefe/clientes/${id}` },
          { texto: piscina.nombre },
        ]}
      />
      {tipo === "piscina" ? (
        <Link href={`/jefe/clientes/${id}/piscinas/${piscinaId}/registro`} className="boton-secundario w-full">
          📋 Registro sanitario (mediciones)
        </Link>
      ) : (
        <Link href={`/jefe/fitosanitarios?jardin=${piscinaId}`} className="boton-secundario w-full">
          ☣️ Tratamientos fitosanitarios de este jardín
        </Link>
      )}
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
      <h1 className="text-2xl font-bold">
        {SITIOS[tipo].icono} Editar {SITIOS[tipo].nombre.toLowerCase()}
      </h1>
      <FormularioAccion accion={editarPiscina.bind(null, piscinaId, id)} textoBoton="Guardar cambios">
        {tipo === "jardin" ? <CamposJardin valores={piscina} completo /> : <CamposPiscina valores={piscina} completo />}
      </FormularioAccion>
      <EditorChecklist
        inicial={checklist}
        estandar={checklistEstandar(tipo)}
        accion={guardarChecklist.bind(null, piscinaId, id)}
      />
    </>
  );
}
