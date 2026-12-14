import { Migas } from "@/components/migas";
import { notFound } from "next/navigation";
import { jefeActual } from "@/lib/datos";
import { CamposPiscina } from "@/components/campos-piscina";
import { FormularioAccion } from "@/components/formulario-accion";
import { crearPiscina } from "../../../acciones";

export const metadata = { title: "Nueva piscina" };

export default async function NuevaPiscina({ params }: PageProps<"/jefe/clientes/[id]/piscinas/nueva">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const { data: cliente } = await supabase.from("clientes").select("nombre").eq("id", id).maybeSingle();
  if (!cliente) notFound();
  return (
    <>
      <Migas
        items={[
          { texto: "Clientes", href: "/jefe/clientes" },
          { texto: cliente.nombre, href: `/jefe/clientes/${id}` },
          { texto: "Nueva piscina" },
        ]}
      />
      <h1 className="text-2xl font-bold">Nueva piscina</h1>
      <FormularioAccion accion={crearPiscina.bind(null, id)} textoBoton="Guardar piscina">
        <CamposPiscina completo />
      </FormularioAccion>
    </>
  );
}
