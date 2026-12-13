import { CamposPiscina } from "@/components/campos-piscina";
import { FormularioAccion } from "@/components/formulario-accion";
import { crearPiscina } from "../../../acciones";

export const metadata = { title: "Nueva piscina" };

export default async function NuevaPiscina({ params }: PageProps<"/clientes/[id]/piscinas/nueva">) {
  const { id } = await params;
  return (
    <>
      <h1 className="text-2xl font-bold">Nueva piscina</h1>
      <FormularioAccion accion={crearPiscina.bind(null, id)} textoBoton="Guardar piscina">
        <CamposPiscina completo />
      </FormularioAccion>
    </>
  );
}
