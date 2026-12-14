import { Migas } from "@/components/migas";
import { CamposCliente } from "@/components/campos-cliente";
import { CamposPiscina } from "@/components/campos-piscina";
import { FormularioAccion } from "@/components/formulario-accion";
import { crearCliente } from "../acciones";

export const metadata = { title: "Nuevo cliente" };

export default function NuevoCliente() {
  return (
    <>
      <Migas items={[{ texto: "Clientes", href: "/jefe/clientes" }, { texto: "Nuevo" }]} />
      <h1 className="text-2xl font-bold">Nuevo cliente</h1>
      <FormularioAccion accion={crearCliente} textoBoton="Guardar cliente">
        <CamposCliente />
        <CamposPiscina />
      </FormularioAccion>
    </>
  );
}
