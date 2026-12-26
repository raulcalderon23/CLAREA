import Link from "next/link";
import type { ReactNode } from "react";
import { IconoAtras } from "@/components/iconos";

/**
 * Cabecera azul de cada pantalla del técnico: atrás a la izquierda, título
 * en el centro y la acción principal a la derecha (p. ej. "Finalizar").
 */
export function BarraSuperior({
  titulo,
  subtitulo,
  atras,
  derecha,
}: {
  titulo: string;
  subtitulo?: string;
  atras?: { href: string; texto: string };
  derecha?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 bg-marca pt-[env(safe-area-inset-top)] text-white print:hidden">
      <div className="mx-auto grid h-14 max-w-xl grid-cols-[1fr_auto_1fr] items-center px-2">
        <div className="min-w-0">
          {atras && (
            <Link href={atras.href} className="flex items-center gap-0.5 py-2 pr-2 text-[15px] font-medium">
              <IconoAtras className="h-6 w-6 shrink-0" />
              <span className="truncate">{atras.texto}</span>
            </Link>
          )}
        </div>
        <div className="min-w-0 max-w-[55vw] text-center">
          <p className="truncate text-[17px] font-semibold leading-tight">{titulo}</p>
          {subtitulo && <p className="truncate text-xs opacity-80">{subtitulo}</p>}
        </div>
        <div className="flex justify-end">{derecha}</div>
      </div>
    </header>
  );
}
