import { notFound } from "next/navigation";
import { usuarioActual } from "@/lib/datos";
import { programarHoy } from "../acciones";

export const metadata = { title: "Cliente" };

type Piscina = {
  id: string;
  nombre: string;
  uso: "privada" | "colectiva";
  desinfeccion: string;
  volumen_m3: number | null;
};

export default async function FichaCliente({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const { supabase } = await usuarioActual();
  const { data: cliente } = await supabase
    .from("clientes")
    .select("id, nombre, tipo, email, telefono, direccion, municipio, notas, piscinas(id, nombre, uso, desinfeccion, volumen_m3)")
    .eq("id", id)
    .maybeSingle();
  if (!cliente) notFound();

  const piscinas = (cliente.piscinas ?? []) as Piscina[];
  const direccion = [cliente.direccion, cliente.municipio].filter(Boolean).join(", ");

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">{cliente.nombre}</h1>
        <p className="capitalize text-slate-600">{cliente.tipo}</p>
      </div>

      <div className="tarjeta space-y-1 text-sm">
        {direccion && (
          <p>
            📍{" "}
            <a className="text-marca underline" href={`https://maps.google.com/?q=${encodeURIComponent(direccion)}`}>
              {direccion}
            </a>
          </p>
        )}
        {cliente.telefono && (
          <p>
            📞 <a className="text-marca underline" href={`tel:${cliente.telefono}`}>{cliente.telefono}</a>
          </p>
        )}
        {cliente.email && <p>✉️ {cliente.email}</p>}
        {cliente.notas && <p className="pt-2 text-slate-600">{cliente.notas}</p>}
      </div>

      <h2 className="text-lg font-semibold">Piscinas</h2>
      <ul className="space-y-2">
        {piscinas.map((p) => (
          <li key={p.id} className="tarjeta flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{p.nombre}</p>
              <p className="text-sm text-slate-600">
                {p.uso === "colectiva" ? "Uso colectivo" : "Privada"} · {p.desinfeccion}
                {p.volumen_m3 ? ` · ${p.volumen_m3} m³` : ""}
              </p>
            </div>
            <form action={programarHoy}>
              <input type="hidden" name="piscina_id" value={p.id} />
              <input type="hidden" name="cliente_id" value={cliente.id} />
              <button className="boton-secundario py-2 text-sm">+ Visita hoy</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
