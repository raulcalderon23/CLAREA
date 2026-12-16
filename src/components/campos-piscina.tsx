export type ValoresPiscina = {
  nombre?: string | null;
  uso?: string | null;
  desinfeccion?: string | null;
  volumen_m3?: number | null;
  direccion?: string | null;
  cubierta?: boolean | null;
  notas?: string | null;
};

/** Campos de una piscina. "completo" añade dirección propia, cubierta y notas. */
export function CamposPiscina({ valores = {}, completo = false }: { valores?: ValoresPiscina; completo?: boolean }) {
  return (
    <fieldset className="tarjeta space-y-3">
      <legend className="px-1 font-semibold">Piscina</legend>
      <input type="hidden" name="servicio" value="piscina" />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="piscina_nombre">Nombre</label>
          <input className="campo" id="piscina_nombre" name="piscina_nombre" defaultValue={valores.nombre ?? "Piscina"} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="volumen_m3">Volumen (m³)</label>
          <input
            className="campo"
            id="volumen_m3"
            name="volumen_m3"
            inputMode="decimal"
            defaultValue={valores.volumen_m3?.toString().replace(".", ",") ?? ""}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="uso">Uso</label>
          <select className="campo" id="uso" name="uso" defaultValue={valores.uso ?? "privada"}>
            <option value="privada">Privada</option>
            <option value="colectiva">Colectiva (registro sanitario)</option>
          </select>
        </div>
        <div>
          <label className="etiqueta" htmlFor="desinfeccion">Tratamiento</label>
          <select className="campo" id="desinfeccion" name="desinfeccion" defaultValue={valores.desinfeccion ?? "cloro"}>
            <option value="cloro">Cloro</option>
            <option value="salino">Salino</option>
            <option value="bromo">Bromo</option>
            <option value="otro">Otro</option>
          </select>
        </div>
      </div>
      {completo && (
        <>
          <div>
            <label className="etiqueta" htmlFor="piscina_direccion">Dirección (si no es la del cliente)</label>
            <input className="campo" id="piscina_direccion" name="piscina_direccion" defaultValue={valores.direccion ?? ""} />
          </div>
          <label className="flex items-center gap-3 py-1">
            <input type="checkbox" name="cubierta" defaultChecked={valores.cubierta ?? false} className="h-6 w-6 accent-marca" />
            Piscina cubierta
          </label>
          <div>
            <label className="etiqueta" htmlFor="piscina_notas">Notas de la piscina</label>
            <textarea className="campo" id="piscina_notas" name="piscina_notas" rows={2} defaultValue={valores.notas ?? ""} />
          </div>
        </>
      )}
    </fieldset>
  );
}
