"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PESTANAS = [
  { href: "/programa/hoy", texto: "Hoy" },
  { href: "/programa/semana", texto: "Semana" },
  { href: "/programa/mes", texto: "Mes" },
];

/** Selector Hoy / Semana / Mes de la sección Programa. */
export function PestanasPrograma() {
  const ruta = usePathname();
  return (
    <div className="grid grid-cols-3 rounded-xl bg-slate-200/70 p-1 text-center text-sm font-semibold">
      {PESTANAS.map((p) => {
        const activa = ruta.startsWith(p.href);
        return (
          <Link
            key={p.href}
            href={p.href}
            className={`rounded-lg py-2 ${activa ? "bg-white text-marca shadow-sm" : "text-slate-600"}`}
          >
            {p.texto}
          </Link>
        );
      })}
    </div>
  );
}
