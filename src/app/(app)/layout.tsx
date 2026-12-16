import Link from "next/link";
import { connection } from "next/server";
import { BotonSugerencia } from "@/components/boton-sugerencia";
import { EstadoSincronizacion } from "@/components/estado-sincronizacion";
import { AvisoConfiguracion } from "@/components/aviso-configuracion";
import { Navegacion } from "@/components/navegacion";
import { supabaseConfigurado } from "@/lib/config";
import { serviciosEmpresa, usuarioActual } from "@/lib/datos";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  await connection(); // siempre en el momento: depende del usuario
  if (!supabaseConfigurado) return <AvisoConfiguracion />;
  const { supabase, perfil } = await usuarioActual();
  const { servicios } = await serviciosEmpresa(supabase);

  return (
    <div className="flex flex-1 flex-col pb-20">
      <header className="sticky top-0 print:hidden z-10 bg-marca pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-lg font-bold leading-tight">Clarea</p>
            <p className="text-xs opacity-80">{perfil.empresas?.nombre}</p>
          </div>
          <EstadoSincronizacion />
          <div className="flex items-center gap-3">
            <BotonSugerencia />
            {perfil.rol === "admin" && (
              <Link href="/jefe" className="rounded-lg bg-white/15 px-2 py-1 text-sm font-medium">
                App de gestión
              </Link>
            )}
            <form action="/auth/salir" method="post">
              <button className="text-sm opacity-90">Salir</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 space-y-4 p-4">{children}</main>
      <Navegacion servicios={servicios} />
    </div>
  );
}
