import { ORIGENES, type ContactoCrm } from "@/lib/crm";

/** Campos de la ficha de un contacto del CRM. */
export function CamposContacto({ c }: { c?: Partial<ContactoCrm> }) {
  return (
    <div className="space-y-3">
      <div>
        <label className="etiqueta" htmlFor="nombre">Nombre de la persona *</label>
        <input className="campo" id="nombre" name="nombre" required maxLength={200} defaultValue={c?.nombre ?? ""} />
      </div>
      <div>
        <label className="etiqueta" htmlFor="organizacion">Comunidad, hotel o empresa</label>
        <input className="campo" id="organizacion" name="organizacion" maxLength={200} defaultValue={c?.organizacion ?? ""} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="telefono">Teléfono</label>
          <input className="campo" id="telefono" name="telefono" type="tel" maxLength={60} defaultValue={c?.telefono ?? ""} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="email">Email</label>
          <input className="campo" id="email" name="email" type="email" maxLength={200} defaultValue={c?.email ?? ""} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiqueta" htmlFor="municipio">Municipio</label>
          <input className="campo" id="municipio" name="municipio" maxLength={120} defaultValue={c?.municipio ?? ""} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="piscinas">Nº de piscinas</label>
          <input className="campo" id="piscinas" name="piscinas" maxLength={50} defaultValue={c?.piscinas ?? ""} />
        </div>
      </div>
      <div>
        <label className="etiqueta" htmlFor="origen">¿Cómo llegó?</label>
        <select className="campo" id="origen" name="origen" defaultValue={c?.origen ?? "manual"}>
          {Object.entries(ORIGENES).map(([v, t]) => (
            <option key={v} value={v}>{t}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="etiqueta" htmlFor="notas">Notas</label>
        <textarea className="campo" id="notas" name="notas" rows={3} maxLength={4000} defaultValue={c?.notas ?? ""} />
      </div>
    </div>
  );
}
