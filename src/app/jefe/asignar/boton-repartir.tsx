"use client";

import { useFormStatus } from "react-dom";

/** Botón de "Repartir" que avisa mientras trabaja (puede tardar si busca direcciones). */
export function BotonRepartir({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="boton w-full bg-slate-900" disabled={pending}>
      {pending ? "Repartiendo… (buscando direcciones)" : texto}
    </button>
  );
}
