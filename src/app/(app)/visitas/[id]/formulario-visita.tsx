"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CampoMedicion } from "@/components/campo-medicion";
import { SubirFotos, type FotoVista } from "@/components/subir-fotos";
import { aNumero, RANGOS, type Parametro } from "@/lib/calidad-agua";
import { comprimirFoto } from "@/lib/imagenes";
import type { TareaChecklist } from "@/lib/checklist";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES } from "@/lib/piscinas";
import { SITIOS, type TipoSitio } from "@/lib/servicios";
import type { TratamientoCierre } from "@/lib/fitosanitarios";
import { CamposTratamientos } from "@/components/campos-tratamientos";
import { Cronometro, olvidarInicio } from "@/components/cronometro";
import { cierreDesdeFormulario, validarCierre } from "@/lib/cierre-visita";
import { esErrorDeRed, guardarVisitaEnCola } from "@/lib/cola-local";
import { guardarCierre } from "./acciones";
import { leerTira, recomendarDosis, type Dosis } from "./acciones-ia";

export type DatosFormulario = {
  id: string;
  empresaId: string;
  /** Email del cliente para el informe (null si no tiene). */
  emailCliente: string | null;
  informeEnviado: boolean;
  notas: string | null;
  tareas: string[];
  /** Tareas que pide esta piscina (las obligatorias van marcadas). */
  checklist: TareaChecklist[];
  /** Piscina (con lecturas del agua) o jardín (sin ellas). */
  tipo: TipoSitio;
  /** Jardín: tratamientos fitosanitarios ya apuntados, carné del técnico y m². */
  tratamientos: TratamientoCierre[];
  carneFito: string | null;
  superficie: number | null;
  /** Hora a la que se empezó (si se pulsó "Empezar"), ISO. */
  inicio: string | null;
  medicion: Partial<Record<Parametro, number | null>> & { transparencia_ok?: boolean | null };
  productos: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos: FotoVista[];
  /** true si la IA está activada (hay clave en el servidor). */
  ia: boolean;
};

const PARAMETROS = Object.keys(RANGOS) as Parametro[];

/** Pasa un Blob a base64 (sin el prefijo data:). */
function aBase64(blob: Blob): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(blob);
  });
}

type FilaProducto = { clave: number; producto: string; cantidad: string; unidad: string };

export function FormularioVisita({ datos }: { datos: DatosFormulario }) {
  const router = useRouter();
  const sitio = SITIOS[datos.tipo];
  const formulario = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  /** Guarda en el servidor; sin cobertura, lo deja en el móvil para enviarlo luego. */
  async function cerrar(estado: "hecha" | "no_realizada") {
    if (!formulario.current) return;
    const cierre = cierreDesdeFormulario(new FormData(formulario.current), estado);
    const aviso = validarCierre(cierre, datos.checklist);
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
    olvidarInicio(datos.id);
    router.push("/programa/hoy");
    router.refresh();
  }
  const hayExtra = MEDICIONES_EXTRA.some((p) => datos.medicion[p] != null);
  const [verExtra, setVerExtra] = useState(hayExtra);

  // IA: valores leídos de la foto (vuelven a montar las casillas con ellos).
  const [iniciales, setIniciales] = useState<Partial<Record<Parametro, number | null>>>(datos.medicion);
  const [version, setVersion] = useState(0);
  const [ia, setIa] = useState<{ ocupado: "tira" | "dosis" | null; mensaje: string | null; error: boolean }>({
    ocupado: null,
    mensaje: null,
    error: false,
  });
  const [dosis, setDosis] = useState<Dosis | null>(null);
  const inputTira = useRef<HTMLInputElement>(null);

  /** Lo que hay escrito ahora en las casillas del agua. */
  function medicionesActuales() {
    const form = formulario.current ? new FormData(formulario.current) : null;
    const actuales: Partial<Record<Parametro, number | null>> = {};
    for (const p of PARAMETROS) {
      const v = form?.get(p);
      actuales[p] = typeof v === "string" ? aNumero(v) : (iniciales[p] ?? null);
    }
    return actuales;
  }

  async function alElegirFotoTira(archivo: File | undefined) {
    if (!archivo) return;
    if (!navigator.onLine) return setIa({ ocupado: null, mensaje: "La IA necesita cobertura.", error: true });
    setIa({ ocupado: "tira", mensaje: null, error: false });
    try {
      const foto = await aBase64(await comprimirFoto(archivo, 1280, 0.85));
      const r = await leerTira(foto);
      if (!r.ok) return setIa({ ocupado: null, mensaje: r.error, error: true });
      if (!r.datos.se_ve_tira) {
        return setIa({ ocupado: null, mensaje: "No veo una tira o kit en la foto. Prueba con más luz y de cerca.", error: true });
      }
      const actuales = medicionesActuales();
      const leidos = (["ph", "cloro_libre", "cloro_combinado", "bromo_total", "acido_isocianurico"] as const).filter(
        (p) => r.datos[p] != null,
      );
      for (const p of leidos) actuales[p] = r.datos[p];
      if (leidos.some((p) => MEDICIONES_EXTRA.includes(p))) setVerExtra(true);
      setIniciales(actuales);
      setVersion((v) => v + 1);
      setIa({
        ocupado: null,
        mensaje: `✨ ${r.datos.nota} Revisa los valores antes de guardar.`,
        error: false,
      });
    } catch {
      setIa({ ocupado: null, mensaje: "No se pudo leer la foto. Prueba otra vez.", error: true });
    } finally {
      if (inputTira.current) inputTira.current.value = "";
    }
  }

  async function pedirDosis() {
    if (!navigator.onLine) return setIa({ ocupado: null, mensaje: "La IA necesita cobertura.", error: true });
    setIa({ ocupado: "dosis", mensaje: null, error: false });
    setDosis(null);
    try {
      const r = await recomendarDosis(datos.id, medicionesActuales());
      if (!r.ok) return setIa({ ocupado: null, mensaje: r.error, error: true });
      setDosis(r.datos);
      setIa({ ocupado: null, mensaje: null, error: false });
    } catch {
      setIa({ ocupado: null, mensaje: "No se pudo calcular. Prueba otra vez.", error: true });
    }
  }

  function anadirDosis(items: Dosis["productos"]) {
    setProductos((ps) => [
      ...ps.filter((p) => p.producto.trim() !== ""),
      ...items.map((d, i) => ({
        clave: Date.now() + i,
        producto: d.producto,
        cantidad: d.cantidad.toLocaleString("es-ES", { maximumFractionDigits: 2 }),
        unidad: d.unidad,
      })),
    ]);
    setDosis(null);
  }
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

  const seccionChecklist = (
    <section className="tarjeta space-y-1">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">✅ Checklist</h2>
        {datos.checklist.some((t) => t.obligatoria) && <p className="text-xs text-slate-500">★ obligatoria</p>}
      </div>
      {datos.checklist.map((t) => (
        <label
          key={t.id}
          className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 has-checked:bg-emerald-50 has-checked:text-slate-500"
        >
          <input
            type="checkbox"
            name="tareas"
            value={t.id}
            defaultChecked={datos.tareas.includes(t.id)}
            className="h-7 w-7 shrink-0 accent-emerald-600"
          />
          <span className="flex-1">{t.texto}</span>
          {t.obligatoria && (
            <span className="text-lg text-amber-500" aria-label="Obligatoria" title="Obligatoria">
              ★
            </span>
          )}
        </label>
      ))}
    </section>
  );

  const seccionProductos = (
    <section className="tarjeta space-y-3">
      <h2 className="text-lg font-semibold">
        {datos.tipo === "jardin" ? "🧴 Productos usados" : "🧪 Dosis (productos echados)"}
      </h2>
      <datalist id="productos-frecuentes">
        {sitio.productos.map((p) => (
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
            {sitio.unidades.map((u) => (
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
  );

  return (
    <form ref={formulario} onSubmit={(e) => e.preventDefault()} className="space-y-4">
      <input type="hidden" name="id" value={datos.id} />

      {datos.tipo === "jardin" ? (
        <>
          <Cronometro visitaId={datos.id} inicial={datos.inicio} />
          <section className="tarjeta space-y-3">
            <h2 className="text-lg font-semibold">📷 Antes</h2>
            <SubirFotos
              empresaId={datos.empresaId}
              visitaId={datos.id}
              iniciales={datos.fotos.filter((f) => f.momento === "antes")}
              momento="antes"
              texto="📷 Foto de antes"
            />
          </section>
          {seccionChecklist}
          {seccionProductos}
          <CamposTratamientos iniciales={datos.tratamientos} carne={datos.carneFito} superficie={datos.superficie} />
          <section className="tarjeta space-y-3">
            <h2 className="text-lg font-semibold">📷 Después</h2>
            <SubirFotos
              empresaId={datos.empresaId}
              visitaId={datos.id}
              iniciales={datos.fotos.filter((f) => f.momento !== "antes")}
              momento="despues"
              texto="📷 Foto de después"
            />
          </section>
        </>
      ) : (
        <>
          {sitio.conMediciones && (
            <section className="tarjeta space-y-3">
              <h2 className="text-lg font-semibold">💧 Lecturas</h2>
              {datos.ia && (
                <>
                  <input
                    ref={inputTira}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => alElegirFotoTira(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    disabled={ia.ocupado !== null}
                    onClick={() => inputTira.current?.click()}
                    className="boton-secundario w-full disabled:opacity-60"
                  >
                    {ia.ocupado === "tira" ? "Leyendo la tira…" : "📷 Foto de la tira (la IA rellena)"}
                  </button>
                </>
              )}
              <div className="grid grid-cols-2 gap-3">
                {MEDICIONES_PRINCIPALES.map((p) => (
                  <CampoMedicion key={`${p}-${version}`} parametro={p} inicial={iniciales[p]} />
                ))}
              </div>
              {verExtra ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {MEDICIONES_EXTRA.map((p) => (
                      <CampoMedicion key={`${p}-${version}`} parametro={p} inicial={iniciales[p]} />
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
              {datos.ia && (
                <button
                  type="button"
                  disabled={ia.ocupado !== null}
                  onClick={pedirDosis}
                  className="boton-secundario w-full disabled:opacity-60"
                >
                  {ia.ocupado === "dosis" ? "Calculando…" : "🧪 ¿Qué echo? (IA)"}
                </button>
              )}
              {ia.mensaje && (
                <p className={`rounded-lg px-3 py-2 text-sm ${ia.error ? "bg-red-50 text-red-700" : "bg-sky-50 text-sky-900"}`}>
                  {ia.mensaje}
                </p>
              )}
              {dosis && (
                <div className="space-y-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-950">
                  {dosis.productos.length === 0 ? (
                    <p>✨ El agua está bien: no hace falta echar nada.</p>
                  ) : (
                    <>
                      <p className="font-semibold">✨ La IA recomienda:</p>
                      <ul className="space-y-1">
                        {dosis.productos.map((d, i) => (
                          <li key={i}>
                            <span className="font-semibold">
                              {d.cantidad.toLocaleString("es-ES", { maximumFractionDigits: 2 })} {d.unidad} de {d.producto}
                            </span>{" "}
                            · {d.motivo}
                          </li>
                        ))}
                      </ul>
                      <button type="button" className="boton w-full py-2 text-sm" onClick={() => anadirDosis(dosis.productos)}>
                        Añadir a productos echados
                      </button>
                    </>
                  )}
                  {dosis.aviso && <p className="text-xs">⚠️ {dosis.aviso}</p>}
                  <p className="text-xs text-sky-800">Es una ayuda: comprueba siempre la etiqueta del producto.</p>
                </div>
              )}
            </section>
          )}
          {seccionProductos}
          {seccionChecklist}
          <section className="tarjeta space-y-3">
            <h2 className="text-lg font-semibold">📷 Fotos</h2>
            <SubirFotos empresaId={datos.empresaId} visitaId={datos.id} iniciales={datos.fotos} />
          </section>
        </>
      )}

      <section className="tarjeta space-y-3">
        <div>
          <label className="etiqueta" htmlFor="notas">Nota para la oficina</label>
          <textarea
            className="campo"
            id="notas"
            name="notas"
            rows={3}
            defaultValue={datos.notas ?? ""}
            placeholder={sitio.ejemploNota}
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
          {enviando ? "Guardando…" : "✓ Finalizar visita"}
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
