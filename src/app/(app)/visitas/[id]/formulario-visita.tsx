"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CampoMedicion } from "@/components/campo-medicion";
import { SubirFotos, type FotoVista } from "@/components/subir-fotos";
import type { Parametro } from "@/lib/calidad-agua";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES, PRODUCTOS_FRECUENTES, TAREAS_PISCINA, UNIDADES } from "@/lib/piscinas";
import { cierreDesdeFormulario, validarCierre } from "@/lib/cierre-visita";
import { esErrorDeRed, guardarVisitaEnCola } from "@/lib/cola-local";
import { guardarCierre } from "./acciones";

export type DatosFormulario = {
  id: string;
  empresaId: string;
  /** Email del cliente para el informe (null si no tiene). */
  emailCliente: string | null;
  informeEnviado: boolean;
  notas: string | null;
  tareas: string[];
  medicion: Partial<Record<Parametro, number | null>> & { transparencia_ok?: boolean | null };
  productos: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos: FotoVista[];
};

type FilaProducto = { clave: number; producto: string; cantidad: string; unidad: string };

export function FormularioVisita({ datos }: { datos: DatosFormulario }) {
  const router = useRouter();
  const formulario = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  /** Guarda en el servidor; sin cobertura, lo deja en el móvil para enviarlo luego. */
  async function cerrar(estado: "hecha" | "no_realizada") {
    if (!formulario.current) return;
    const cierre = cierreDesdeFormulario(new FormData(formulario.current), estado);
    const aviso = validarCierre(cierre);
    if (aviso) return setError(aviso);
    setError(null);
    setEnviando(true);
    try {
      if (!navigator.onLine) {
        await guardarVisitaEnCola(cierre);
      } else {
        const r = await guardarCierre(cierre);
        if (r.error) {
          setEnviando(false);
          return setError(r.error);
        }
      }
    } catch (e) {
      if (!esErrorDeRed(e)) {
        setEnviando(false);
        return setError("No se pudo guardar. Inténtalo otra vez.");
      }
      await guardarVisitaEnCola(cierre);
    }
    router.push("/programa/hoy");
    router.refresh();
  }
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
    <form ref={formulario} onSubmit={(e) => e.preventDefault()} className="space-y-4">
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
        {datos.emailCliente && (
          <label className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm">
            <input
              type="checkbox"
              name="enviar_informe"
              defaultChecked={!datos.informeEnviado}
              className="mt-0.5 h-6 w-6 shrink-0 accent-marca"
            />
            <span>
              ✉️ Enviar informe al cliente
              <span className="block text-slate-500">{datos.emailCliente}</span>
            </span>
          </label>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={() => cerrar("hecha")}
          className="boton w-full bg-emerald-600 py-4 text-lg active:bg-emerald-700"
          disabled={enviando}
        >
          {enviando ? "Guardando…" : "✓ Hecha"}
        </button>
        <button
          type="button"
          onClick={() => cerrar("no_realizada")}
          className="boton-secundario w-full text-red-700 ring-red-300" disabled={enviando}>
          No se ha podido hacer
        </button>
      </section>
    </form>
  );
}
