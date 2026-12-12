import { FormularioCliente } from "./formulario";

export const metadata = { title: "Nuevo cliente" };

export default function NuevoCliente() {
  return (
    <>
      <h1 className="text-2xl font-bold">Nuevo cliente</h1>
      <FormularioCliente />
    </>
  );
}
