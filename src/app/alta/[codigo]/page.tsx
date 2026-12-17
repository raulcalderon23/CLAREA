import Link from "next/link";
import { AvisoConfiguracion } from "@/components/aviso-configuracion";
import { supabaseConfigurado } from "@/lib/config";
import { crearClienteServidor } from "@/lib/supabase/server";
import { FormularioAlta } from "./formulario";

export const metadata = { title: "Alta de cliente", robots: { index: false, follow: false } };

/** Página pública que abre el cliente desde el enlace que le manda su empresa. */
export default async function Alta({ params }: PageProps<"/alta/[codigo]">) {
  if (!supabaseConfigurado) return <AvisoConfiguracion />;
  const { codigo } = await params;
  const supabase = await crearClienteServidor();
  const { data } = await supabase.rpc("ver_enlace_alta", { codigo_enlace: codigo });
  const enlace = (data as { empresa: string; servicio: string }[] | null)?.[0];

  return (
    <main className="mx-auto w-full max-w-xl flex-1 space-y-4 p-4 pb-10">
      {enlace ? (
        <>
          <header className="space-y-1 pt-2">
            <p className="text-sm font-medium text-marca">{enlace.empresa}</p>
            <h1 className="text-2xl font-bold">Tus datos para el mantenimiento</h1>
            <p className="text-slate-600">Rellénalo en 2 minutos. Así llegamos a tu piscina sin tener que llamarte.</p>
          </header>
          <FormularioAlta codigo={codigo} empresa={enlace.empresa} />
        </>
      ) : (
        <div className="tarjeta mt-10 space-y-2 text-center">
          <p className="text-lg font-semibold">Este enlace ya no funciona</p>
          <p className="text-slate-600">Pide uno nuevo a tu empresa de mantenimiento.</p>
        </div>
      )}
      <p className="text-center text-xs text-slate-500">
        Con <Link href="/" className="underline">Clarea</Link> ·{" "}
        <Link href="/legal/privacidad" className="underline">Privacidad</Link>
      </p>
    </main>
  );
}
