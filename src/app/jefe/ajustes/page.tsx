import { jefeActual, serviciosEmpresa } from "@/lib/datos";
import { FormularioServicios } from "./formulario-servicios";

export const metadata = { title: "Ajustes" };

/** Ajustes de la empresa. De momento: qué servicios hace. */
export default async function Ajustes() {
  const { supabase } = await jefeActual();
  const { servicios, migrada } = await serviciosEmpresa(supabase);
  return (
    <>
      <h1 className="text-2xl font-bold">Ajustes</h1>
      {!migrada && (
        <p className="tarjeta bg-amber-50 text-sm text-amber-900 ring-amber-300">
          Para activar la jardinería hay que aplicar antes la migración 0013 en Supabase.
        </p>
      )}
      <FormularioServicios actuales={servicios} />
    </>
  );
}
