import { FormularioEmpresa } from "./formulario";

export const metadata = { title: "Bienvenida" };

export default function Bienvenida() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Bienvenido a Clarea</h1>
        <p className="text-slate-600">Primero, cuéntanos cómo se llama tu empresa.</p>
      </div>
      <FormularioEmpresa />
    </main>
  );
}
