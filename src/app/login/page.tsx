import Link from "next/link";
import { cookies } from "next/headers";
import { COOKIE_INVITACION } from "@/lib/equipo";
import { AvisoConfiguracion } from "@/components/aviso-configuracion";
import { supabaseConfigurado } from "@/lib/config";
import { FormularioLogin } from "./formulario";

export const metadata = { title: "Entrar" };

export default async function Login() {
  if (!supabaseConfigurado) return <AvisoConfiguracion />;
  const invitado = (await cookies()).has(COOKIE_INVITACION);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-marca">Clarea</h1>
        <p className="text-slate-600">Mantenimiento de piscinas, sin papeles.</p>
      </div>
      {invitado && (
        <p className="tarjeta text-center text-sm">
          👋 Te han invitado a un equipo. Crea tu cuenta con tu email y una contraseña.
        </p>
      )}
      <FormularioLogin invitado={invitado} />
      <p className="text-center text-xs text-slate-500">
        <Link href="/" className="underline">Qué es Clarea</Link> ·{" "}
        <Link href="/legal/privacidad" className="underline">Privacidad</Link> ·{" "}
        <Link href="/legal/aviso-legal" className="underline">Aviso legal</Link>
      </p>
    </main>
  );
}
