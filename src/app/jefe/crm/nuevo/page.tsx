import { FormularioAccion } from "@/components/formulario-accion";
import { Migas } from "@/components/migas";
import { hoyEnEspana } from "@/lib/datos";
import { crearContacto } from "../acciones";
import { CamposContacto } from "../campos-contacto";

export const metadata = { title: "Nuevo contacto" };

export default function NuevoContacto() {
  return (
    <>
      <Migas items={[{ texto: "CRM", href: "/jefe/crm" }, { texto: "Nuevo" }]} />
      <h1 className="text-2xl font-bold">Nuevo contacto</h1>
      <FormularioAccion accion={crearContacto} textoBoton="Guardar contacto">
        <CamposContacto />
        <div className="grid grid-cols-[1fr_10rem] gap-3">
          <div>
            <label className="etiqueta" htmlFor="proxima_accion">Próximo paso</label>
            <input className="campo" id="proxima_accion" name="proxima_accion" placeholder="p. ej. Llamar para presupuesto" maxLength={300} />
          </div>
          <div>
            <label className="etiqueta" htmlFor="proxima_fecha">Cuándo</label>
            <input className="campo" id="proxima_fecha" name="proxima_fecha" type="date" defaultValue={hoyEnEspana()} />
          </div>
        </div>
      </FormularioAccion>
    </>
  );
}
