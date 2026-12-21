"use client";

import Link from "next/link";
import { useState } from "react";
import { IconoBuscar, IconoFlecha } from "@/components/iconos";

export type ClienteFila = { id: string; nombre: string; direccion: string; piscinas: number };

const sinAcentos = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Lista de clientes con buscador y letras, como en la app de Skimmer. */
export function ListaClientes({ clientes }: { clientes: ClienteFila[] }) {
  const [busqueda, setBusqueda] = useState("");
  const q = sinAcentos(busqueda.trim());
  const visibles = q ? clientes.filter((c) => sinAcentos(`${c.nombre} ${c.direccion}`).includes(q)) : clientes;
  const grupos = new Map<string, ClienteFila[]>();
  for (const c of visibles) {
    const letra = sinAcentos(c.nombre.charAt(0)).toUpperCase() || "#";
    grupos.set(letra, [...(grupos.get(letra) ?? []), c]);
  }

  return (
    <>
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 bg-fondo-app px-4 py-3">
        <label className="flex items-center gap-2 rounded-xl bg-white px-3 ring-1 ring-slate-200">
          <IconoBuscar className="h-5 w-5 text-slate-400" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar cliente o dirección"
            className="w-full bg-transparent py-3 text-base outline-none"
          />
        </label>
      </div>
      {visibles.length === 0 && <p className="px-4 py-10 text-center text-slate-500">Ningún cliente coincide.</p>}
      {[...grupos].map(([letra, lista]) => (
        <section key={letra}>
          <h2 className="titulo-seccion pt-2">{letra}</h2>
          <ul className="grupo">
            {lista.map((c) => (
              <li key={c.id}>
                <Link href={`/clientes/${c.id}`} className="fila active:bg-slate-50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-medium">{c.nombre}</span>
                    <span className="block truncate text-sm text-slate-500">
                      {c.direccion || `${c.piscinas} ${c.piscinas === 1 ? "piscina" : "piscinas"}`}
                    </span>
                  </span>
                  <IconoFlecha className="h-5 w-5 shrink-0 text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
