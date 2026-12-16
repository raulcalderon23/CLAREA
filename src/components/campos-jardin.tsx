import { RIEGOS } from "@/lib/jardines";

export type ValoresJardin = {
  nombre?: string | null;
  superficie_m2?: number | null;
  setos_m?: number | null;
  riego?: string | null;
  minutos_previstos?: number | null;
  direccion?: string | null;
  notas?: string | null;
};

/** Campos de un jardín. "completo" añade dirección propia y notas. */
export function CamposJardin({ valores = {}, completo = false }: { valores?: ValoresJardin; completo?: boolean }) {
  return (
    <fieldset className="tarjeta space-y-3">
      <legend className="px-1 font-semibold">Jardín</legend>
      <input type="hidden" name="servicio" value="jardin" />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="piscina_nombre">Nombre</label>
          <input className="campo" id="piscina_nombre" name="piscina_nombre" defaultValue={valores.nombre ?? "Jardín"} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="superficie_m2">Césped (m²)</label>
          <input
            className="campo"
            id="superficie_m2"
            name="superficie_m2"
            inputMode="decimal"
            defaultValue={valores.superficie_m2?.toString().replace(".", ",") ?? ""}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="setos_m">Setos (metros)</label>
          <input
            className="campo"
            id="setos_m"
            name="setos_m"
            inputMode="decimal"
            defaultValue={valores.setos_m?.toString().replace(".", ",") ?? ""}
          />
        </div>
        <div>
          <label className="etiqueta" htmlFor="riego">Riego</label>
          <select className="campo" id="riego" name="riego" defaultValue={valores.riego ?? "automatico"}>
            {Object.entries(RIEGOS).map(([valor, texto]) => (
              <option key={valor} value={valor}>{texto}</option>
            ))}
          </select>
        </div>
      </div>
      {completo && (
        <>
          <div>
            <label className="etiqueta" htmlFor="minutos_previstos">Tiempo previsto por visita (minutos)</label>
            <input
              className="campo"
              id="minutos_previstos"
              name="minutos_previstos"
              inputMode="numeric"
              placeholder="60"
              defaultValue={valores.minutos_previstos ?? ""}
            />
            <p className="mt-1 text-xs text-slate-500">Para comparar con lo que tarda de verdad el técnico.</p>
          </div>
          <div>
            <label className="etiqueta" htmlFor="piscina_direccion">Dirección (si no es la del cliente)</label>
            <input className="campo" id="piscina_direccion" name="piscina_direccion" defaultValue={valores.direccion ?? ""} />
          </div>
          <div>
            <label className="etiqueta" htmlFor="piscina_notas">Notas del jardín</label>
            <textarea
              className="campo"
              id="piscina_notas"
              name="piscina_notas"
              rows={2}
              defaultValue={valores.notas ?? ""}
              placeholder="Llave del cuarto de riego, plantas delicadas, dónde dejar los restos…"
            />
          </div>
        </>
      )}
    </fieldset>
  );
}
