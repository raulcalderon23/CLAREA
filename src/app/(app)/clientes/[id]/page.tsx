import Link from "next/link";
import { notFound } from "next/navigation";
import { hoyEnEspana, usuarioActual } from "@/lib/datos";
import { programarVisita } from "../acciones";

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
  const { supabase, perfil } = await usuarioActual();
  const esJefe = perfil.rol === "admin";
  const { data: cliente } = await supabase
    .from("clientes")
    .select("id, nombre, tipo, email, telefono, direccion, municipio, notas, piscinas(id, nombre, uso, desinfeccion, volumen_m3)")
    .eq("id", id)
    .maybeSingle();
  if (!cliente) notFound();

  const { data: tecnicos } = esJefe
    ? await supabase.from("perfiles").select("id, nombre").order("nombre")
    : { data: null };

  const piscinas = (cliente.piscinas ?? []) as Piscina[];
  const direccion = [cliente.direccion, cliente.municipio].filter(Boolean).join(", ");

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{cliente.nombre}</h1>
          <p className="capitalize text-slate-600">{cliente.tipo}</p>
        </div>
        <Link href={`/clientes/${cliente.id}/editar`} className="boton-secundario px-3 py-2 text-sm">
          ✏️ Editar
        </Link>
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

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Piscinas</h2>
        <Link href={`/clientes/${cliente.id}/piscinas/nueva`} className="text-sm text-marca underline">
          + Añadir piscina
        </Link>
      </div>
      <ul className="space-y-2">
        {piscinas.map((p) => (
          <li key={p.id}>
            <Link href={`/clientes/${cliente.id}/piscinas/${p.id}`} className="tarjeta flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{p.nombre}</p>
              <p className="text-sm text-slate-600">
                {p.uso === "colectiva" ? "Uso colectivo" : "Privada"} · {p.desinfeccion}
                {p.volumen_m3 ? ` · ${p.volumen_m3} m³` : ""}
              </p>
            </div>
            <span className="text-sm text-marca">✏️</span>
            </Link>
          </li>
        ))}
      </ul>

      {piscinas.length > 0 && (
        <form action={programarVisita} className="tarjeta space-y-3">
          <h2 className="text-lg font-semibold">Programar visita</h2>
          <input type="hidden" name="cliente_id" value={cliente.id} />
          {piscinas.length === 1 ? (
            <input type="hidden" name="piscina_id" value={piscinas[0].id} />
          ) : (
            <div>
              <label className="etiqueta" htmlFor="piscina_id">Piscina</label>
              <select className="campo" id="piscina_id" name="piscina_id">
                {piscinas.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="etiqueta" htmlFor="fecha">Día</label>
              <input className="campo" id="fecha" name="fecha" type="date" defaultValue={hoyEnEspana()} required />
            </div>
            <div>
              <label className="etiqueta" htmlFor="hora">Hora (opcional)</label>
              <input className="campo" id="hora" name="hora" type="time" step={900} />
            </div>
            {esJefe && tecnicos && (
              <div className="col-span-2">
                <label className="etiqueta" htmlFor="tecnico_id">Técnico</label>
                <select className="campo" id="tecnico_id" name="tecnico_id" defaultValue={perfil.id}>
                  {tecnicos.map((t) => (
                    <option key={t.id} value={t.id}>{t.nombre}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <button className="boton w-full">Programar</button>
        </form>
      )}
    </>
  );
}
