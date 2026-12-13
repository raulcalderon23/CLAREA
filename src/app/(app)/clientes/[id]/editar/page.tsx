import { notFound } from "next/navigation";
import { CamposCliente } from "@/components/campos-cliente";
import { FormularioAccion } from "@/components/formulario-accion";
import { usuarioActual } from "@/lib/datos";
import { editarCliente } from "../../acciones";

export const metadata = { title: "Editar cliente" };

export default async function EditarCliente({ params }: PageProps<"/clientes/[id]/editar">) {
  const { id } = await params;
  const { supabase } = await usuarioActual();
  const { data: cliente } = await supabase
    .from("clientes")
    .select("nombre, tipo, email, telefono, direccion, municipio, codigo_postal, notas")
    .eq("id", id)
    .maybeSingle();
  if (!cliente) notFound();

  return (
    <>
      <h1 className="text-2xl font-bold">Editar cliente</h1>
      <FormularioAccion accion={editarCliente.bind(null, id)} textoBoton="Guardar cambios">
        <CamposCliente valores={cliente} />
      </FormularioAccion>
    </>
  );
}
