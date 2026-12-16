import { Migas } from "@/components/migas";
import { notFound } from "next/navigation";
import { jefeActual, serviciosEmpresa } from "@/lib/datos";
import { FormularioAccion } from "@/components/formulario-accion";
import { CamposSitioNuevo } from "@/components/campos-sitio-nuevo";
import { SITIOS } from "@/lib/servicios";
import { crearPiscina } from "../../../acciones";

export const metadata = { title: "Añadir" };

export default async function NuevaPiscina({ params }: PageProps<"/jefe/clientes/[id]/piscinas/nueva">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const [{ data: cliente }, { tipos }] = await Promise.all([
    supabase.from("clientes").select("nombre").eq("id", id).maybeSingle(),
    serviciosEmpresa(supabase),
  ]);
  if (!cliente) notFound();
  const titulo = "Añadir " + tipos.map((t) => SITIOS[t].nombre.toLowerCase()).join(" o ");
  return (
    <>
      <Migas
        items={[
          { texto: "Clientes", href: "/jefe/clientes" },
          { texto: cliente.nombre, href: `/jefe/clientes/${id}` },
          { texto: titulo },
        ]}
      />
      <h1 className="text-2xl font-bold">{titulo}</h1>
      <FormularioAccion accion={crearPiscina.bind(null, id)} textoBoton="Guardar">
        <CamposSitioNuevo tipos={tipos} completo />
      </FormularioAccion>
    </>
  );
}
