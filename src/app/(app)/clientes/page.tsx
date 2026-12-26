import { BarraSuperior } from "@/components/tecnico/barra-superior";
import { usuarioActual } from "@/lib/datos";
import { ListaClientes, type ClienteFila } from "./lista-clientes";

export const metadata = { title: "Clientes" };

/** Clientes de la empresa (solo consulta: los da de alta la oficina). */
export default async function Clientes() {
  const { supabase } = await usuarioActual();
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nombre, direccion, municipio, piscinas(id)")
    .order("nombre")
    .returns<{ id: string; nombre: string; direccion: string | null; municipio: string | null; piscinas: { id: string }[] }[]>();
  const clientes: ClienteFila[] = (data ?? []).map((c) => ({
    id: c.id,
    nombre: c.nombre,
    direccion: [c.direccion, c.municipio].filter(Boolean).join(", "),
    piscinas: c.piscinas?.length ?? 0,
  }));

  return (
    <>
      <BarraSuperior titulo="Clientes" subtitulo={`${clientes.length} en total`} />
      <main className="mx-auto w-full max-w-xl pb-6">
        {error && <p className="p-4 text-red-600">No se pudieron cargar los clientes: {error.message}</p>}
        <ListaClientes clientes={clientes} />
      </main>
    </>
  );
}
