"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { SubirFotos, type FotoVista } from "@/components/subir-fotos";
import { BarraSuperior } from "@/components/tecnico/barra-superior";
import type { Parametro } from "@/lib/calidad-agua";
import type { TareaChecklist } from "@/lib/checklist";
import { cierreDesdeFormulario, validarCierre } from "@/lib/cierre-visita";
import { esErrorDeRed, guardarVisitaEnCola } from "@/lib/cola-local";
import { comprimirFoto } from "@/lib/imagenes";
import { numeroEs } from "@/lib/lecturas";
import { MEDICIONES_EXTRA, MEDICIONES_PRINCIPALES } from "@/lib/piscinas";
import { guardarCierre } from "./acciones";
import { leerTira, recomendarDosis, type Dosis as DosisIA } from "./acciones-ia";
import { Checklist } from "./checklist";
import { Dosis, type LineaDosis } from "./dosis";
import { Lecturas, type ValoresLectura } from "./lecturas";

export type DatosFormulario = {
  id: string;
  empresaId: string;
  cliente: string;
  subtitulo: string;
  /** Email del cliente para el informe (null si no tiene). */
  emailCliente: string | null;
  informeEnviado: boolean;
  notas: string | null;
  tareas: string[];
  /** Tareas que pide esta piscina (las obligatorias van marcadas). */
  checklist: TareaChecklist[];
  medicion: Partial<Record<Parametro, number | null>> & { transparencia_ok?: boolean | null };
  productos: { producto: string; cantidad: number | null; unidad: string | null }[];
  fotos: FotoVista[];
  /** true si la IA está activada (hay clave en el servidor). */
  ia: boolean;
};

function aBase64(blob: Blob): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(blob);
  });
}

const texto = (n: number | null | undefined) => (n == null ? undefined : numeroEs(Number(n)));

/**
 * La parada del técnico, en el orden de Skimmer: historial reciente arriba
 * (lo pone la página), lecturas, dosis, checklist, fotos y nota. "Finalizar"
 * va arriba a la derecha. Sin cobertura, se guarda en el móvil.
 */
export function FormularioVisita({
  datos,
  arriba,
  abajo,
}: {
  datos: DatosFormulario;
  arriba?: ReactNode;
  abajo?: ReactNode;
}) {
  const router = useRouter();
  const formulario = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [lecturas, setLecturas] = useState<ValoresLectura>(() => {
    const v: ValoresLectura = {};
    for (const p of [...MEDICIONES_PRINCIPALES, ...MEDICIONES_EXTRA]) {
      const t = texto(datos.medicion[p]);
      if (t) v[p] = t;
    }
    return v;
  });
  const [verExtra, setVerExtra] = useState(MEDICIONES_EXTRA.some((p) => lecturas[p]));
  const [dosis, setDosis] = useState<LineaDosis[]>(() =>
    datos.productos.map((p, i) => ({
      clave: i,
      producto: p.producto,
      cantidad: texto(p.cantidad) ?? "",
      unidad: p.unidad ?? "kg",
    })),
  );
  const [hechas, setHechas] = useState<string[]>(datos.tareas);

  // IA (opcional): leer la tira con una foto y proponer la dosis.
  const [ia, setIa] = useState<{ ocupado: "tira" | "dosis" | null; mensaje: string | null; error: boolean }>({
    ocupado: null,
    mensaje: null,
    error: false,
  });
  const [propuesta, setPropuesta] = useState<DosisIA | null>(null);
  const inputTira = useRef<HTMLInputElement>(null);

  const numeros = () =>
    Object.fromEntries(
      Object.entries(lecturas).map(([p, v]) => [p, v ? Number(v.replace(",", ".")) : null]),
    ) as Partial<Record<Parametro, number | null>>;

  async function alElegirFotoTira(archivo: File | undefined) {
    if (!archivo) return;
    if (!navigator.onLine) return setIa({ ocupado: null, mensaje: "La IA necesita cobertura.", error: true });
    setIa({ ocupado: "tira", mensaje: null, error: false });
    try {
      const r = await leerTira(await aBase64(await comprimirFoto(archivo, 1280, 0.85)));
      if (!r.ok) return setIa({ ocupado: null, mensaje: r.error, error: true });
      if (!r.datos.se_ve_tira) {
        return setIa({ ocupado: null, mensaje: "No veo una tira en la foto. Prueba con más luz y de cerca.", error: true });
      }
      const leidos = (["ph", "cloro_libre", "cloro_combinado", "bromo_total", "acido_isocianurico"] as const).filter(
        (p) => r.datos[p] != null,
      );
      setLecturas((v) => ({ ...v, ...Object.fromEntries(leidos.map((p) => [p, numeroEs(r.datos[p]!)])) }));
      if (leidos.some((p) => MEDICIONES_EXTRA.includes(p))) setVerExtra(true);
      setIa({ ocupado: null, mensaje: `${r.datos.nota} Revisa los valores.`, error: false });
    } catch {
      setIa({ ocupado: null, mensaje: "No se pudo leer la foto. Prueba otra vez.", error: true });
    } finally {
      if (inputTira.current) inputTira.current.value = "";
    }
  }

  async function pedirDosis() {
    if (!navigator.onLine) return setIa({ ocupado: null, mensaje: "La IA necesita cobertura.", error: true });
    setIa({ ocupado: "dosis", mensaje: null, error: false });
    setPropuesta(null);
    try {
      const r = await recomendarDosis(datos.id, numeros());
      if (!r.ok) return setIa({ ocupado: null, mensaje: r.error, error: true });
      setPropuesta(r.datos);
      setIa({ ocupado: null, mensaje: null, error: false });
    } catch {
      setIa({ ocupado: null, mensaje: "No se pudo calcular. Prueba otra vez.", error: true });
    }
  }

  async function cerrar(estado: "hecha" | "no_realizada") {
    if (!formulario.current) return;
    const cierre = cierreDesdeFormulario(new FormData(formulario.current), estado);
    const aviso = validarCierre(cierre, datos.checklist);
    if (aviso) {
      setError(aviso);
      formulario.current.querySelector("#error-parada")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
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
    router.push("/ruta");
    router.refresh();
  }

  const parametros = verExtra ? [...MEDICIONES_PRINCIPALES, ...MEDICIONES_EXTRA] : MEDICIONES_PRINCIPALES;

  return (
    <form ref={formulario} onSubmit={(e) => e.preventDefault()}>
      <input type="hidden" name="id" value={datos.id} />
      <BarraSuperior
        titulo={datos.cliente}
        subtitulo={datos.subtitulo}
        atras={{ href: "/ruta", texto: "Ruta" }}
        derecha={
          <button
            type="button"
            onClick={() => cerrar("hecha")}
            disabled={enviando}
            className="rounded-lg bg-white px-3 py-1.5 text-[15px] font-bold text-marca disabled:opacity-60"
          >
            {enviando ? "Guardando…" : "Finalizar"}
          </button>
        }
      />

      <main className="mx-auto w-full max-w-xl pb-6">
        {arriba}

        <div className="flex items-end justify-between pr-4">
          <h2 className="titulo-seccion">Lecturas</h2>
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
                className="pb-1.5 text-sm font-semibold text-marca disabled:opacity-50"
              >
                {ia.ocupado === "tira" ? "Leyendo…" : "Leer tira con foto"}
              </button>
            </>
          )}
        </div>
        <Lecturas
          parametros={parametros}
          valores={lecturas}
          alCambiar={(p, v) => setLecturas((x) => ({ ...x, [p]: v }))}
        />
        {verExtra ? (
          <label className="mt-2 flex items-center gap-3 px-4 py-2 text-[15px]">
            <input
              type="checkbox"
              name="transparencia_ok"
              defaultChecked={datos.medicion.transparencia_ok ?? false}
              className="h-6 w-6 accent-marca"
            />
            Se ve bien el fondo (transparencia)
          </label>
        ) : (
          <button type="button" className="px-4 py-3 text-sm font-semibold text-marca" onClick={() => setVerExtra(true)}>
            + Más lecturas
          </button>
        )}

        <div className="flex items-end justify-between pr-4">
          <h2 className="titulo-seccion">Dosis</h2>
          {datos.ia && (
            <button
              type="button"
              disabled={ia.ocupado !== null}
              onClick={pedirDosis}
              className="pb-1.5 text-sm font-semibold text-marca disabled:opacity-50"
            >
              {ia.ocupado === "dosis" ? "Calculando…" : "¿Qué echo?"}
            </button>
          )}
        </div>
        {ia.mensaje && (
          <p className={`mx-4 mb-2 rounded-lg px-3 py-2 text-sm ${ia.error ? "bg-red-50 text-red-700" : "bg-sky-50 text-sky-900"}`}>
            {ia.mensaje}
          </p>
        )}
        {propuesta && (
          <div className="mx-4 mb-2 space-y-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-950">
            {propuesta.productos.length === 0 ? (
              <p>El agua está bien: no hace falta echar nada.</p>
            ) : (
              <>
                <ul className="space-y-1">
                  {propuesta.productos.map((d, i) => (
                    <li key={i}>
                      <b>
                        {numeroEs(d.cantidad)} {d.unidad} de {d.producto}
                      </b>{" "}
                      · {d.motivo}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="boton w-full py-2 text-sm"
                  onClick={() => {
                    setDosis((ls) => [
                      ...ls,
                      ...propuesta.productos.map((d, i) => ({
                        clave: Date.now() + i,
                        producto: d.producto,
                        cantidad: numeroEs(d.cantidad),
                        unidad: d.unidad,
                      })),
                    ]);
                    setPropuesta(null);
                  }}
                >
                  Añadir a la dosis
                </button>
              </>
            )}
            {propuesta.aviso && <p className="text-xs">⚠️ {propuesta.aviso}</p>}
            <p className="text-xs text-sky-800">Es una ayuda: comprueba siempre la etiqueta del producto.</p>
          </div>
        )}
        <Dosis lineas={dosis} alCambiar={setDosis} />

        <div className="flex items-end justify-between pr-4">
          <h2 className="titulo-seccion">Checklist</h2>
          <p className="pb-1.5 text-xs text-slate-500">
            Desliza a la derecha{datos.checklist.some((t) => t.obligatoria) ? " · ★ obligatoria" : ""}
          </p>
        </div>
        <Checklist tareas={datos.checklist} hechas={hechas} alCambiar={setHechas} />

        <h2 className="titulo-seccion">Fotos</h2>
        <div className="grupo p-4">
          <SubirFotos empresaId={datos.empresaId} visitaId={datos.id} iniciales={datos.fotos} />
        </div>

        <h2 className="titulo-seccion">Nota para la oficina</h2>
        <div className="grupo">
          <textarea
            name="notas"
            rows={3}
            defaultValue={datos.notas ?? ""}
            aria-label="Nota para la oficina"
            placeholder="Todo bien / agua algo verde, he echado choque / no había nadie para abrir…"
            className="block w-full resize-none px-4 py-3 text-base outline-none"
          />
          {datos.emailCliente && (
            <label className="fila text-[15px]">
              <span className="flex-1">
                Enviar informe al cliente
                <span className="block text-xs text-slate-500">{datos.emailCliente}</span>
              </span>
              <input
                type="checkbox"
                name="enviar_informe"
                defaultChecked={!datos.informeEnviado}
                className="h-6 w-6 accent-marca"
              />
            </label>
          )}
        </div>

        <div id="error-parada" className="px-4 pt-4">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
        </div>

        {abajo}

        <div className="space-y-3 px-4 pt-6">
          <button
            type="button"
            onClick={() => cerrar("hecha")}
            className="boton w-full bg-emerald-600 py-4 text-lg active:bg-emerald-700"
            disabled={enviando}
          >
            {enviando ? "Guardando…" : "Finalizar parada"}
          </button>
          <button
            type="button"
            onClick={() => cerrar("no_realizada")}
            className="w-full py-2 text-sm font-semibold text-red-700"
            disabled={enviando}
          >
            Saltar parada (escribe el motivo en la nota)
          </button>
        </div>
      </main>
    </form>
  );
}
