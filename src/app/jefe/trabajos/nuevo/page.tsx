import { Migas } from "@/components/migas";
import { datosJardineria, jefeActual } from "@/lib/datos";
import { TIPOS_INCIDENCIA, type TipoIncidencia } from "@/lib/incidencias";
import { piscinasParaElegir } from "@/lib/trabajos-servidor";
import { guardarTrabajo } from "../acciones";
import { FormularioTrabajo, type ValoresTrabajo } from "../formulario-trabajo";

export const metadata = { title: "Nuevo presupuesto" };

/** Nuevo trabajo. Con ?piscina=… o ?incidencia=… llega ya rellenado. */
export default async function NuevoTrabajo({ searchParams }: PageProps<"/jefe/trabajos/nuevo">) {
  const { piscina, incidencia } = await searchParams;
  const { supabase } = await jefeActual();
  const [piscinas, jardineria] = await Promise.all([piscinasParaElegir(supabase), datosJardineria(supabase)]);

  const valores: ValoresTrabajo = { piscinaId: typeof piscina === "string" ? piscina : null };
  if (typeof incidencia === "string") {
    const { data: i } = await supabase
      .from("incidencias")
      .select("id, piscina_id, tipo, descripcion")
      .eq("id", incidencia)
      .maybeSingle<{ id: string; piscina_id: string; tipo: TipoIncidencia; descripcion: string }>();
    if (i) {
      Object.assign(valores, {
        piscinaId: i.piscina_id,
        incidenciaId: i.id,
        titulo: (i.tipo === "mejora"
          ? i.descripcion
          : `${TIPOS_INCIDENCIA[i.tipo]?.texto ?? "Reparación"}: ${i.descripcion}`
        ).slice(0, 200),
        descripcion: i.descripcion,
      });
    }
  }

  return (
    <>
      <Migas items={[{ texto: "Trabajos", href: "/jefe/trabajos" }, { texto: "Nuevo" }]} />
      <h1 className="text-2xl font-bold">Nuevo presupuesto</h1>
      {piscinas.length === 0 ? (
        <p className="tarjeta text-slate-600">Primero da de alta un cliente con su piscina o jardín.</p>
      ) : (
        <FormularioTrabajo
          accion={guardarTrabajo.bind(null, null)}
          piscinas={piscinas}
          tarifas={{ cesped_m2: jardineria.tarifa_cesped_m2, seto_m: jardineria.tarifa_seto_m }}
          valores={valores}
          textoBoton="Guardar presupuesto"
        />
      )}
    </>
  );
}
