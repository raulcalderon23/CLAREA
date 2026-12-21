"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoClientes, IconoMas, IconoRuta, IconoTrabajos } from "@/components/iconos";

// Las cuatro pestañas de la app del técnico, como en Skimmer.
const PESTANAS = [
  { href: "/ruta", texto: "Ruta", Icono: IconoRuta, activa: ["/ruta", "/visitas"] },
  { href: "/clientes", texto: "Clientes", Icono: IconoClientes, activa: ["/clientes"] },
  { href: "/trabajos", texto: "Trabajos", Icono: IconoTrabajos, activa: ["/trabajos"] },
  { href: "/mas", texto: "Más", Icono: IconoMas, activa: ["/mas", "/guia"] },
];

/** Barra inferior para usar con el pulgar. */
export function PestanasTecnico() {
  const ruta = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] print:hidden">
      <ul className="mx-auto flex max-w-xl">
        {PESTANAS.map(({ href, texto, Icono, activa }) => {
          const actual = activa.some((a) => ruta.startsWith(a));
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={actual ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] font-semibold ${
                  actual ? "text-marca" : "text-slate-500"
                }`}
              >
                <Icono className="h-6 w-6" />
                {texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
