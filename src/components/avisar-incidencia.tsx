"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { esErrorDeRed, guardarIncidenciaEnCola } from "@/lib/cola-local";
import { enviarIncidencia } from "@/lib/enviar-incidencia";
import { comprimirFoto } from "@/lib/imagenes";
import {
  MAX_DESCRIPCION,
  TIPOS_INCIDENCIA,
  validarIncidencia,
  type NuevaIncidencia,
  type TipoIncidencia,
} from "@/lib/incidencias";
import { crearClienteNavegador } from "@/lib/supabase/client";

type Estado = { fase: "cerrado" } | { fase: "abierto" } | { fase: "enviando" } | { fase: "hecho"; enMovil: boolean };

/**
 * Botón "Avisar de un problema": el técnico elige el tipo, escribe una frase
 * y, si quiere, hace una foto. Llega a la app de gestión. Sin cobertura se
 * guarda en el móvil y se envía sola al volver la señal.
 */
export function AvisarIncidencia({
  empresaId,
  piscinaId,
  visitaId = null,
}: {
  empresaId: string;
  piscinaId: string;
  visitaId?: string | null;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>({ fase: "cerrado" });
  const [tipo, setTipo] = useState<TipoIncidencia>("averia");
  const [descripcion, setDescripcion] = useState("");
  const [urgente, setUrgente] = useState(false);
  const [foto, setFoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const entradaFoto = useRef<HTMLInputElement>(null);

  function reiniciar() {
    if (foto) URL.revokeObjectURL(foto.url);
    setTipo("averia");
    setDescripcion("");
    setUrgente(false);
    setFoto(null);
    setError(null);
  }

  async function alElegirFoto(archivo: File | undefined) {
    if (!archivo) return;
    try {
      const blob = await comprimirFoto(archivo);
      if (foto) URL.revokeObjectURL(foto.url);
      setFoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError("No se pudo usar esa foto. Prueba con otra.");
    } finally {
      if (entradaFoto.current) entradaFoto.current.value = "";
    }
  }

  async function enviar() {
    const incidencia: NuevaIncidencia = {
      id: crypto.randomUUID(),
      empresaId,
      piscinaId,
      visitaId,
      tipo,
      descripcion: descripcion.trim(),
      urgente,
      fotoRuta: null,
    };
    const aviso = validarIncidencia(incidencia);
    if (aviso) return setError(aviso);
    setError(null);
    setEstado({ fase: "enviando" });

    const blob = foto?.blob ?? null;
    try {
      if (!navigator.onLine) throw new TypeError("sin cobertura");
      const r = await enviarIncidencia(crearClienteNavegador(), incidencia, blob);
      if (r.error) {
        setEstado({ fase: "abierto" });
        return setError(r.error);
      }
      reiniciar();
      setEstado({ fase: "hecho", enMovil: false });
      router.refresh();
    } catch (e) {
      if (!esErrorDeRed(e)) {
        setEstado({ fase: "abierto" });
        return setError("No se pudo enviar. Inténtalo otra vez.");
      }
      await guardarIncidenciaEnCola(incidencia, blob);
      reiniciar();
      setEstado({ fase: "hecho", enMovil: true });
    }
  }

  if (estado.fase === "cerrado" || estado.fase === "hecho") {
    return (
      <div className="space-y-2">
        {estado.fase === "hecho" && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {estado.enMovil
              ? "⏳ Aviso guardado en el móvil. Se enviará a la oficina cuando haya cobertura."
              : "✓ Aviso enviado a la oficina."}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="boton-secundario w-full text-amber-800 ring-amber-300"
            onClick={() => setEstado({ fase: "abierto" })}
          >
            ⚠️ Avisar de un problema
          </button>
          {/* Como en Jobber o Aspire: el técnico detecta trabajo que se le puede ofrecer al cliente. */}
          <button
            type="button"
            className="boton-secundario w-full text-emerald-800 ring-emerald-300"
            onClick={() => {
              setTipo("mejora");
              setEstado({ fase: "abierto" });
            }}
          >
            💡 Proponer trabajo extra
          </button>
        </div>
      </div>
    );
  }

  const enviando = estado.fase === "enviando";
  return (
    <section className="tarjeta space-y-3 ring-amber-300">
      <h2 className="text-lg font-semibold">{tipo === "mejora" ? "💡 Proponer trabajo extra" : "⚠️ Avisar a la oficina"}</h2>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo de problema">
        {(Object.keys(TIPOS_INCIDENCIA) as TipoIncidencia[]).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={tipo === t}
            onClick={() => setTipo(t)}
            className={`rounded-xl px-2 py-3 text-sm font-medium ring-1 ${
              tipo === t ? "bg-amber-100 text-amber-900 ring-amber-400" : "bg-white text-slate-700 ring-slate-200"
            }`}
          >
            <span className="block text-xl" aria-hidden>
              {TIPOS_INCIDENCIA[t].icono}
            </span>
            {TIPOS_INCIDENCIA[t].texto}
          </button>
        ))}
      </div>

      <div>
        <label className="etiqueta" htmlFor="descripcion-incidencia">
          ¿Qué pasa?
        </label>
        <textarea
          id="descripcion-incidencia"
          className="campo"
          rows={3}
          maxLength={MAX_DESCRIPCION}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="La bomba hace ruido / pierde agua por el skimmer / no queda cloro en pastillas…"
        />
      </div>

      <input
        ref={entradaFoto}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => alElegirFoto(e.target.files?.[0])}
      />
      {foto ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto.url} alt="Foto del problema" className="h-20 w-20 rounded-lg object-cover" />
          <button
            type="button"
            className="text-sm text-slate-600 underline"
            onClick={() => {
              URL.revokeObjectURL(foto.url);
              setFoto(null);
            }}
          >
            Quitar foto
          </button>
        </div>
      ) : (
        <button type="button" className="boton-secundario w-full" onClick={() => entradaFoto.current?.click()}>
          📷 Añadir foto
        </button>
      )}

      <label className="flex items-center gap-3 py-1">
        <input
          type="checkbox"
          checked={urgente}
          onChange={(e) => setUrgente(e.target.checked)}
          className="h-6 w-6 accent-red-600"
        />
        Es urgente
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="button" className="boton w-full" onClick={enviar} disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar aviso"}
      </button>
      <button
        type="button"
        className="w-full text-sm text-slate-600 underline"
        disabled={enviando}
        onClick={() => {
          reiniciar();
          setEstado({ fase: "cerrado" });
        }}
      >
        Cancelar
      </button>
    </section>
  );
}
