"use client";

import { useRef, useState } from "react";
import { comprimirFoto } from "@/lib/imagenes";
import { crearClienteNavegador } from "@/lib/supabase/client";

export type FotoVista = { id: string; url: string };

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

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (archivos.length === 0) return;
    setError(null);
    setSubiendo((n) => n + archivos.length);
    const supabase = crearClienteNavegador();

    for (const archivo of archivos) {
      try {
        const blob = await comprimirFoto(archivo);
        const id = crypto.randomUUID();
        const ruta = `${empresaId}/${visitaId}/${id}.jpg`;
        const { error: errorSubida } = await supabase.storage
          .from("fotos")
          .upload(ruta, blob, { contentType: "image/jpeg" });
        if (errorSubida) throw errorSubida;
        const { error: errorFila } = await supabase
          .from("fotos_visita")
          .insert({ id, empresa_id: empresaId, visita_id: visitaId, ruta });
        if (errorFila) throw errorFila;
        setFotos((f) => [...f, { id, url: URL.createObjectURL(blob) }]);
      } catch (err) {
        setError("No se pudo subir una foto. ¿Hay cobertura? " + (err instanceof Error ? err.message : ""));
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
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f.id} src={f.url} alt="Foto de la visita" className="aspect-square w-full rounded-lg object-cover" />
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
