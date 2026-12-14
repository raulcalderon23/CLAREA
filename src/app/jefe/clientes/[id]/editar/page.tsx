import { notFound } from "next/navigation";
import { Migas } from "@/components/migas";
import { CamposCliente } from "@/components/campos-cliente";
import { FormularioAccion } from "@/components/formulario-accion";
import { jefeActual } from "@/lib/datos";
import { editarCliente } from "../../acciones";

export const metadata = { title: "Editar cliente" };

export default async function EditarCliente({ params }: PageProps<"/jefe/clientes/[id]/editar">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const { data: cliente } = await supabase
    .from("clientes")
    .select("nombre, tipo, email, telefono, direccion, municipio, codigo_postal, notas")
    .eq("id", id)
    .maybeSingle();
  if (!cliente) notFound();

  return (
    <>
      <Migas
        items={[
          { texto: "Clientes", href: "/jefe/clientes" },
          { texto: cliente.nombre, href: `/jefe/clientes/${id}` },
          { texto: "Editar" },
        ]}
      />
      <h1 className="text-2xl font-bold">Editar cliente</h1>
      <FormularioAccion accion={editarCliente.bind(null, id)} textoBoton="Guardar cambios">
        <CamposCliente valores={cliente} />
      </FormularioAccion>
    </>
  );
}
