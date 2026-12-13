import { notFound } from "next/navigation";
import { CamposPiscina } from "@/components/campos-piscina";
import { FormularioAccion } from "@/components/formulario-accion";
import { usuarioActual } from "@/lib/datos";
import { editarPiscina } from "../../../acciones";

export const metadata = { title: "Editar piscina" };

export default async function EditarPiscina({ params }: PageProps<"/clientes/[id]/piscinas/[piscinaId]">) {
  const { id, piscinaId } = await params;
  const { supabase } = await usuarioActual();
  const { data: piscina } = await supabase
    .from("piscinas")
    .select("nombre, uso, desinfeccion, volumen_m3, direccion, cubierta, notas")
    .eq("id", piscinaId)
    .eq("cliente_id", id)
    .maybeSingle();
  if (!piscina) notFound();

  return (
    <>
      <h1 className="text-2xl font-bold">Editar piscina</h1>
      <FormularioAccion accion={editarPiscina.bind(null, piscinaId, id)} textoBoton="Guardar cambios">
        <CamposPiscina valores={piscina} completo />
      </FormularioAccion>
    </>
  );
}
