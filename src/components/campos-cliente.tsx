export type ValoresCliente = {
  nombre?: string | null;
  tipo?: string | null;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  municipio?: string | null;
  codigo_postal?: string | null;
  notas?: string | null;
};

export function CamposCliente({ valores = {} }: { valores?: ValoresCliente }) {
  const v = (x: string | null | undefined) => x ?? "";
  return (
    <fieldset className="tarjeta space-y-3">
      <legend className="px-1 font-semibold">Cliente</legend>
      <div>
        <label className="etiqueta" htmlFor="nombre">Nombre *</label>
        <input className="campo" id="nombre" name="nombre" required placeholder="Comunidad Los Pinos" defaultValue={v(valores.nombre)} />
      </div>
      <div>
        <label className="etiqueta" htmlFor="tipo">Tipo</label>
        <select className="campo" id="tipo" name="tipo" defaultValue={valores.tipo ?? "particular"}>
          <option value="particular">Particular</option>
          <option value="comunidad">Comunidad de vecinos</option>
          <option value="hotel">Hotel / alojamiento</option>
          <option value="otro">Otro</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="telefono">Teléfono</label>
          <input className="campo" id="telefono" name="telefono" type="tel" defaultValue={v(valores.telefono)} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="email">Email (para informes)</label>
          <input className="campo" id="email" name="email" type="email" defaultValue={v(valores.email)} />
        </div>
      </div>
      <div>
        <label className="etiqueta" htmlFor="direccion">Dirección</label>
        <input className="campo" id="direccion" name="direccion" defaultValue={v(valores.direccion)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="municipio">Municipio</label>
          <input className="campo" id="municipio" name="municipio" defaultValue={v(valores.municipio)} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="codigo_postal">C. postal</label>
          <input className="campo" id="codigo_postal" name="codigo_postal" inputMode="numeric" defaultValue={v(valores.codigo_postal)} />
        </div>
      </div>
      <div>
        <label className="etiqueta" htmlFor="notas">Notas (llaves, perro, horario…)</label>
        <textarea className="campo" id="notas" name="notas" rows={2} defaultValue={v(valores.notas)} />
      </div>
    </fieldset>
  );
}
