import { datosJardineria, jefeActual, serviciosEmpresa } from "@/lib/datos";
import { FormularioJardineria } from "./formulario-jardineria";
import { FormularioServicios } from "./formulario-servicios";

export const metadata = { title: "Ajustes" };

/** Ajustes de la empresa: qué servicios hace y, si hace jardinería, sus tarifas. */
export default async function Ajustes() {
  const { supabase } = await jefeActual();
  const [{ servicios, migrada }, jardineria] = await Promise.all([serviciosEmpresa(supabase), datosJardineria(supabase)]);
  return (
    <>
      <h1 className="text-2xl font-bold">Ajustes</h1>
      {!migrada && (
        <p className="tarjeta bg-amber-50 text-sm text-amber-900 ring-amber-300">
          Para activar la jardinería hay que aplicar antes la migración 0013 en Supabase.
        </p>
      )}
      <FormularioServicios actuales={servicios} />
      {servicios.includes("jardineria") && <FormularioJardineria datos={jardineria} />}
    </>
  );
}
