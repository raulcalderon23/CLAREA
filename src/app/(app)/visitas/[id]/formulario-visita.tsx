"use client";

import { useActionState, useState } from "react";
import { CampoMedicion } from "@/components/campo-medicion";
import { SubirFotos, type FotoVista } from "@/components/subir-fotos";
import type { Parametro } from "@/lib/calidad-agua";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES, PRODUCTOS_FRECUENTES, TAREAS_PISCINA, UNIDADES } from "@/lib/piscinas";
import { cerrarVisita } from "./acciones";

export type DatosFormulario = {
  id: string;
  empresaId: string;
  notas: string | null;
  tareas: string[];
  medicion: Partial<Record<Parametro, number | null>> & { transparencia_ok?: boolean | null };
  productos: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos: FotoVista[];
};

type FilaProducto = { clave: number; producto: string; cantidad: string; unidad: string };

export function FormularioVisita({ datos }: { datos: DatosFormulario }) {
  const [estado, accion, enviando] = useActionState(cerrarVisita, undefined);
  const hayExtra = MEDICIONES_EXTRA.some((p) => datos.medicion[p] != null);
  const [verExtra, setVerExtra] = useState(hayExtra);
  const [productos, setProductos] = useState<FilaProducto[]>(
    datos.productos.map((p, i) => ({
      clave: i,
      producto: p.producto,
      cantidad: p.cantidad?.toString().replace(".", ",") ?? "",
      unidad: p.unidad ?? "kg",
    }))
  );

  const cambiarProducto = (clave: number, campo: keyof FilaProducto, valor: string) =>
    setProductos((ps) => ps.map((p) => (p.clave === clave ? { ...p, [campo]: valor } : p)));

  return (
    <form action={accion} className="space-y-4">
      <input type="hidden" name="id" value={datos.id} />

      <section className="tarjeta space-y-3">
        <h2 className="text-lg font-semibold">💧 Agua</h2>
        <div className="grid grid-cols-2 gap-3">
          {MEDICIONES_PRINCIPALES.map((p) => (
            <CampoMedicion key={p} parametro={p} inicial={datos.medicion[p]} />
          ))}
        </div>
        {verExtra ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              {MEDICIONES_EXTRA.map((p) => (
                <CampoMedicion key={p} parametro={p} inicial={datos.medicion[p]} />
              ))}
            </div>
            <label className="flex items-center gap-3 py-1">
              <input
                type="checkbox"
                name="transparencia_ok"
                defaultChecked={datos.medicion.transparencia_ok ?? false}
                className="h-6 w-6 accent-marca"
              />
              Se ve bien el fondo (transparencia)
            </label>
          </>
        ) : (
          <button type="button" className="text-sm text-marca underline" onClick={() => setVerExtra(true)}>
            + Más mediciones (cloro combinado, temperatura…)
          </button>
        )}
      </section>

      <section className="tarjeta space-y-1">
        <h2 className="mb-2 text-lg font-semibold">✅ Tareas</h2>
        {TAREAS_PISCINA.map((t) => (
          <label key={t.id} className="flex items-center gap-3 py-2">
            <input
              type="checkbox"
              name="tareas"
              value={t.id}
              defaultChecked={datos.tareas.includes(t.id)}
              className="h-6 w-6 accent-marca"
            />
            {t.texto}
          </label>
        ))}
      </section>

      <section className="tarjeta space-y-3">
        <h2 className="text-lg font-semibold">🧪 Productos echados</h2>
        <datalist id="productos-frecuentes">
          {PRODUCTOS_FRECUENTES.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        {productos.map((p) => (
          <div key={p.clave} className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
            <input
              className="campo w-full"
              name="producto"
              list="productos-frecuentes"
              placeholder="Producto"
              value={p.producto}
              onChange={(e) => cambiarProducto(p.clave, "producto", e.target.value)}
            />
            <input
              className="campo flex-1"
              name="cantidad"
              inputMode="decimal"
              placeholder="Cant."
              value={p.cantidad}
              onChange={(e) => cambiarProducto(p.clave, "cantidad", e.target.value)}
            />
            <select
              className="campo w-28 px-2"
              name="unidad"
              value={p.unidad}
              onChange={(e) => cambiarProducto(p.clave, "unidad", e.target.value)}
            >
              {UNIDADES.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Quitar producto"
              className="px-2 text-slate-400"
              onClick={() => setProductos((ps) => ps.filter((x) => x.clave !== p.clave))}
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          className="text-sm text-marca underline"
          onClick={() => setProductos((ps) => [...ps, { clave: Date.now(), producto: "", cantidad: "", unidad: "kg" }])}
        >
          + Añadir producto
        </button>
      </section>

      <section className="tarjeta space-y-3">
        <h2 className="text-lg font-semibold">📷 Fotos</h2>
        <SubirFotos empresaId={datos.empresaId} visitaId={datos.id} iniciales={datos.fotos} />
      </section>

      <section className="tarjeta space-y-3">
        <div>
          <label className="etiqueta" htmlFor="notas">Nota para el jefe</label>
          <textarea
            className="campo"
            id="notas"
            name="notas"
            rows={3}
            defaultValue={datos.notas ?? ""}
            placeholder="Todo bien / agua algo verde, he echado choque / no había nadie para abrir…"
          />
        </div>
        {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
        <button
          name="estado"
          value="hecha"
          className="boton w-full bg-emerald-600 py-4 text-lg active:bg-emerald-700"
          disabled={enviando}
        >
          {enviando ? "Guardando…" : "✓ Hecha"}
        </button>
        <button name="estado" value="no_realizada" className="boton-secundario w-full text-red-700 ring-red-300" disabled={enviando}>
          No se ha podido hacer
        </button>
      </section>
    </form>
  );
}
