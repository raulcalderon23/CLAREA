"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ENLACES = [
  { href: "/hoy", texto: "Hoy", icono: "📍" },
  { href: "/semana", texto: "Semana", icono: "🗓️" },
  { href: "/clientes", texto: "Clientes", icono: "👥" },
  { href: "/registro", texto: "Registro", icono: "📋" },
];

/** Barra inferior, pensada para usar con el pulgar. */
export function Navegacion() {
  const ruta = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-xl">
        {ENLACES.map((e) => {
          const activo = ruta.startsWith(e.href);
          return (
            <li key={e.href} className="flex-1">
              <Link
                href={e.href}
                className={`flex flex-col items-center py-2 text-xs font-medium ${activo ? "text-marca" : "text-slate-500"}`}
              >
                <span className="text-xl" aria-hidden>{e.icono}</span>
                {e.texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
