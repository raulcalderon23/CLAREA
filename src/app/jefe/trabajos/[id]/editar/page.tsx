import { notFound } from "next/navigation";
import { Migas } from "@/components/migas";
import { jefeActual } from "@/lib/datos";
import { codigoTrabajo } from "@/lib/trabajos";
import { leerTrabajo, piscinasParaElegir } from "@/lib/trabajos-servidor";
import { guardarTrabajo } from "../../acciones";
import { FormularioTrabajo } from "../../formulario-trabajo";

export const metadata = { title: "Editar presupuesto" };

export default async function EditarTrabajo({ params }: PageProps<"/jefe/trabajos/[id]/editar">) {
  const { id } = await params;
  const { supabase } = await jefeActual();
  const [t, piscinas] = await Promise.all([leerTrabajo(supabase, id), piscinasParaElegir(supabase)]);
  if (!t) notFound();

  return (
    <>
      <Migas
        items={[
          { texto: "Trabajos", href: "/jefe/trabajos" },
          { texto: codigoTrabajo(t.numero), href: `/jefe/trabajos/${id}` },
          { texto: "Editar" },
        ]}
      />
      <h1 className="text-2xl font-bold">Editar {codigoTrabajo(t.numero)}</h1>
      <FormularioTrabajo
        accion={guardarTrabajo.bind(null, id)}
        piscinas={piscinas}
        valores={{
          piscinaId: t.piscina_id,
          titulo: t.titulo,
          descripcion: t.descripcion,
          iva: t.iva,
          validezDias: t.validez_dias,
          lineas: t.trabajo_lineas,
        }}
        textoBoton="Guardar cambios"
      />
    </>
  );
}
