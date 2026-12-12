"use client";

import { useActionState } from "react";
import { crearCliente } from "../acciones";

export function FormularioCliente() {
  const [estado, accion, enviando] = useActionState(crearCliente, undefined);
  return (
    <form action={accion} className="space-y-4">
      <fieldset className="tarjeta space-y-3">
        <legend className="px-1 font-semibold">Cliente</legend>
        <div>
          <label className="etiqueta" htmlFor="nombre">Nombre *</label>
          <input className="campo" id="nombre" name="nombre" required placeholder="Comunidad Los Pinos" />
        </div>
        <div>
          <label className="etiqueta" htmlFor="tipo">Tipo</label>
          <select className="campo" id="tipo" name="tipo" defaultValue="particular">
            <option value="particular">Particular</option>
            <option value="comunidad">Comunidad de vecinos</option>
            <option value="hotel">Hotel / alojamiento</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="etiqueta" htmlFor="telefono">Teléfono</label>
            <input className="campo" id="telefono" name="telefono" type="tel" />
          </div>
          <div>
            <label className="etiqueta" htmlFor="email">Email (para informes)</label>
            <input className="campo" id="email" name="email" type="email" />
          </div>
        </div>
        <div>
          <label className="etiqueta" htmlFor="direccion">Dirección</label>
          <input className="campo" id="direccion" name="direccion" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="etiqueta" htmlFor="municipio">Municipio</label>
            <input className="campo" id="municipio" name="municipio" />
          </div>
          <div>
            <label className="etiqueta" htmlFor="codigo_postal">C. postal</label>
            <input className="campo" id="codigo_postal" name="codigo_postal" inputMode="numeric" />
          </div>
        </div>
        <div>
          <label className="etiqueta" htmlFor="notas">Notas (llaves, perro, horario…)</label>
          <textarea className="campo" id="notas" name="notas" rows={2} />
        </div>
      </fieldset>

      <fieldset className="tarjeta space-y-3">
        <legend className="px-1 font-semibold">Piscina</legend>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="etiqueta" htmlFor="piscina_nombre">Nombre</label>
            <input className="campo" id="piscina_nombre" name="piscina_nombre" defaultValue="Piscina" />
          </div>
          <div>
            <label className="etiqueta" htmlFor="volumen_m3">Volumen (m³)</label>
            <input className="campo" id="volumen_m3" name="volumen_m3" inputMode="decimal" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="etiqueta" htmlFor="uso">Uso</label>
            <select className="campo" id="uso" name="uso" defaultValue="privada">
              <option value="privada">Privada</option>
              <option value="colectiva">Colectiva (registro sanitario)</option>
            </select>
          </div>
          <div>
            <label className="etiqueta" htmlFor="desinfeccion">Tratamiento</label>
            <select className="campo" id="desinfeccion" name="desinfeccion" defaultValue="cloro">
              <option value="cloro">Cloro</option>
              <option value="salino">Salino</option>
              <option value="bromo">Bromo</option>
              <option value="otro">Otro</option>
            </select>
          </div>
        </div>
      </fieldset>

      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Guardando…" : "Guardar cliente"}
      </button>
    </form>
  );
}
