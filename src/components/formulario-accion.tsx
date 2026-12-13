"use client";

import { useActionState, type ReactNode } from "react";

type Accion = (estado: { error?: string } | undefined, form: FormData) => Promise<{ error?: string } | undefined>;

/** Formulario con botón de guardar y mensaje de error, para cualquier acción. */
export function FormularioAccion({
  accion,
  textoBoton,
  children,
}: {
  accion: Accion;
  textoBoton: string;
  children: ReactNode;
}) {
  const [estado, enviar, enviando] = useActionState(accion, undefined);
  return (
    <form action={enviar} className="space-y-4">
      {children}
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Guardando…" : textoBoton}
      </button>
    </form>
  );
}
