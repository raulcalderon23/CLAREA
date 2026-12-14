import { Migas } from "@/components/migas";
import { jefeActual } from "@/lib/datos";
import { iaConfigurada } from "@/lib/ia";
import { Importador } from "./importador";

export const metadata = { title: "Alta rápida de clientes" };

export default async function Importar() {
  await jefeActual();
  return (
    <>
      <Migas items={[{ texto: "Clientes", href: "/jefe/clientes" }, { texto: "Alta rápida" }]} />
      <h1 className="text-2xl font-bold">✨ Alta rápida con IA</h1>
      <p className="text-sm text-slate-600">
        Copia tu lista de clientes de un Excel (selecciona las celdas y copia), de WhatsApp o de tus notas, y pégala
        abajo. La IA saca los clientes y sus piscinas; tú los revisas antes de guardar.
      </p>
      {iaConfigurada ? (
        <Importador />
      ) : (
        <p className="tarjeta text-sm text-amber-800">
          La IA aún no está activada. Hay que poner la clave <code>ANTHROPIC_API_KEY</code> en Vercel.
        </p>
      )}
    </>
  );
}
