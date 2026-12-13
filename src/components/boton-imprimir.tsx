"use client";

/** Abre el diálogo de imprimir, desde el que se puede "Guardar como PDF". */
export function BotonImprimir({ texto = "⬇️ Descargar PDF" }: { texto?: string }) {
  return (
    <button type="button" className="boton w-full print:hidden" onClick={() => window.print()}>
      {texto}
    </button>
  );
}
