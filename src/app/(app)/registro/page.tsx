import { usuarioActual } from "@/lib/datos";

export const metadata = { title: "Registro sanitario" };

export default async function Registro() {
  const { supabase } = await usuarioActual();
  const { count } = await supabase
    .from("piscinas")
    .select("id", { count: "exact", head: true })
    .eq("uso", "colectiva")
    .eq("activa", true);

  return (
    <>
      <h1 className="text-2xl font-bold">Registro sanitario</h1>
      <div className="tarjeta space-y-2 text-slate-600">
        <p>
          Tienes <strong className="text-foreground">{count ?? 0}</strong> piscinas de uso colectivo que necesitan
          registro de controles.
        </p>
        <p className="text-sm">
          En la fase 3 aquí podrás ver y descargar el libro de registro de cada piscina, con las mediciones de cada
          visita.
        </p>
      </div>
    </>
  );
}
