import { Migas } from "@/components/migas";
import { CamposCliente } from "@/components/campos-cliente";
import { FormularioAccion } from "@/components/formulario-accion";
import { CamposSitioNuevo } from "@/components/campos-sitio-nuevo";
import { jefeActual, serviciosEmpresa } from "@/lib/datos";
import { crearCliente } from "../acciones";

export const metadata = { title: "Nuevo cliente" };

export default async function NuevoCliente() {
  const { supabase } = await jefeActual();
  const { tipos } = await serviciosEmpresa(supabase);
  return (
    <>
      <Migas items={[{ texto: "Clientes", href: "/jefe/clientes" }, { texto: "Nuevo" }]} />
      <h1 className="text-2xl font-bold">Nuevo cliente</h1>
      <FormularioAccion accion={crearCliente} textoBoton="Guardar cliente">
        <CamposCliente />
        <CamposSitioNuevo tipos={tipos} />
      </FormularioAccion>
    </>
  );
}
