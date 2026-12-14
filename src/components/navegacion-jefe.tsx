"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// App del jefe: separada de la del técnico (otra barra, otro color).
const ENLACES = [
  { href: "/jefe", texto: "Panel", icono: "📊" },
  { href: "/jefe/asignar", texto: "Asignar", icono: "🗂️" },
  { href: "/jefe/clientes", texto: "Clientes", icono: "👥" },
  { href: "/jefe/registro", texto: "Registro", icono: "📋" },
  { href: "/jefe/equipo", texto: "Equipo", icono: "👷" },
];

export function NavegacionJefe() {
  const ruta = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] print:hidden">
      <ul className="mx-auto flex max-w-3xl">
        {ENLACES.map((e) => {
          const activo =
            e.href === "/jefe" ? ruta === "/jefe" || ruta.startsWith("/jefe/visitas") : ruta.startsWith(e.href);
          return (
            <li key={e.href} className="flex-1">
              <Link
                href={e.href}
                className={`flex flex-col items-center py-2 text-xs font-medium ${activo ? "text-slate-900" : "text-slate-500"}`}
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
