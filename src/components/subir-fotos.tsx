"use client";

import { useEffect, useRef, useState } from "react";
import { esErrorDeRed, guardarFotoEnCola, leerCola } from "@/lib/cola-local";
import { comprimirFoto } from "@/lib/imagenes";
import { crearClienteNavegador } from "@/lib/supabase/client";

export type FotoVista = { id: string; url: string; enMovil?: boolean };

/** Hace o elige fotos, las comprime y las sube al momento. */
export function SubirFotos({
  empresaId,
  visitaId,
  iniciales,
}: {
  empresaId: string;
  visitaId: string;
  iniciales: FotoVista[];
}) {
  const [fotos, setFotos] = useState<FotoVista[]>(iniciales);
  const [subiendo, setSubiendo] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);

  // Fotos de esta visita que se hicieron sin cobertura y aún no se han subido.
  useEffect(() => {
    leerCola().then((cola) => {
      const locales: FotoVista[] = cola.flatMap(([, el]) =>
        el.tipo === "foto" && el.visitaId === visitaId ? [{ id: el.id, url: URL.createObjectURL(el.blob), enMovil: true }] : []
      );
      if (locales.length) setFotos((f) => [...f, ...locales.filter((l) => !f.some((x) => x.id === l.id))]);
    });
  }, [visitaId]);

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (archivos.length === 0) return;
    setError(null);
    setSubiendo((n) => n + archivos.length);
    const supabase = crearClienteNavegador();

    for (const archivo of archivos) {
      let blob: Blob | null = null;
      const id = crypto.randomUUID();
      try {
        blob = await comprimirFoto(archivo);
        if (!navigator.onLine) throw new TypeError("sin cobertura");
        const ruta = `${empresaId}/${visitaId}/${id}.jpg`;
        const { error: errorSubida } = await supabase.storage
          .from("fotos")
          .upload(ruta, blob, { contentType: "image/jpeg" });
        if (errorSubida) throw errorSubida;
        const { error: errorFila } = await supabase
          .from("fotos_visita")
          .insert({ id, empresa_id: empresaId, visita_id: visitaId, ruta });
        if (errorFila) throw errorFila;
        setFotos((f) => [...f, { id, url: URL.createObjectURL(blob!) }]);
      } catch (err) {
        if (blob && esErrorDeRed(err)) {
          // Sin cobertura: la foto se queda en el móvil y se sube luego.
          await guardarFotoEnCola({ id, empresaId, visitaId, blob });
          setFotos((f) => [...f, { id, url: URL.createObjectURL(blob!), enMovil: true }]);
        } else {
          setError("No se pudo subir una foto. " + (err instanceof Error ? err.message : ""));
        }
      } finally {
        setSubiendo((n) => n - 1);
      }
    }
  }

  return (
    <div className="space-y-2">
      {fotos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {fotos.map((f) => (
            <div key={f.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt="Foto de la visita" className="aspect-square w-full rounded-lg object-cover" />
              {f.enMovil && (
                <span className="absolute bottom-1 left-1 rounded bg-amber-100 px-1 text-[10px] font-semibold text-amber-900">
                  ⏳ en el móvil
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      <input ref={entrada} type="file" accept="image/*" capture="environment" multiple hidden onChange={alElegir} />
      <button type="button" className="boton-secundario w-full" onClick={() => entrada.current?.click()} disabled={subiendo > 0}>
        {subiendo > 0 ? `Subiendo ${subiendo}…` : "📷 Añadir foto"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
