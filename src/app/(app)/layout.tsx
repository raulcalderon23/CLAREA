import { connection } from "next/server";
import { AvisoConfiguracion } from "@/components/aviso-configuracion";
import { EstadoSincronizacion } from "@/components/estado-sincronizacion";
import { PestanasTecnico } from "@/components/tecnico/pestanas";
import { supabaseConfigurado } from "@/lib/config";
import { usuarioActual } from "@/lib/datos";

/**
 * App del técnico (móvil). Cada pantalla pone su propia cabecera azul
 * (BarraSuperior); aquí van las pestañas de abajo y el aviso de sincronización.
 */
export default async function LayoutTecnico({ children }: LayoutProps<"/">) {
  await connection(); // siempre en el momento: depende del usuario
  if (!supabaseConfigurado) return <AvisoConfiguracion />;
  await usuarioActual();

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-fondo-app pb-[calc(4rem+env(safe-area-inset-bottom))]">
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 flex justify-center">
        <div className="pointer-events-auto">
          <EstadoSincronizacion />
        </div>
      </div>
      <PestanasTecnico />
    </div>
  );
}
