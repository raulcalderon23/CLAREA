import { cookies } from "next/headers";
import { COOKIE_INVITACION } from "@/lib/equipo";
import { FormularioEmpresa, FormularioUnirse } from "./formulario";

export const metadata = { title: "Bienvenida" };

export default async function Bienvenida() {
  const codigo = (await cookies()).get(COOKIE_INVITACION)?.value;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Bienvenido a Clarea</h1>
        <p className="text-slate-600">
          {codigo ? "Te han invitado a un equipo. Solo falta tu nombre." : "¿Vienes a trabajar en un equipo o a crear tu empresa?"}
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="font-semibold">👷 Me ha invitado mi empresa</h2>
        <FormularioUnirse codigo={codigo} />
      </section>

      {codigo ? (
        <details className="text-sm">
          <summary className="cursor-pointer text-marca">No, quiero crear mi propia empresa</summary>
          <div className="mt-3">
            <FormularioEmpresa />
          </div>
        </details>
      ) : (
        <section className="space-y-2">
          <h2 className="font-semibold">🏢 Llevo la empresa o trabajo por mi cuenta</h2>
          <FormularioEmpresa />
        </section>
      )}
    </main>
  );
}
