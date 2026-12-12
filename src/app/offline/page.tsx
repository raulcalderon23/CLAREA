export const metadata = { title: "Sin conexión" };

export default function SinConexion() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-5xl">📶</p>
      <h1 className="text-xl font-bold">Sin cobertura</h1>
      <p className="text-slate-600">
        Esta pantalla no estaba guardada en el móvil. En cuanto vuelva la conexión podrás seguir.
      </p>
    </main>
  );
}
