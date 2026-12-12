/** Se muestra mientras no estén puestas las claves de Supabase. */
export function AvisoConfiguracion() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold text-marca">Clarea</h1>
      <div className="tarjeta space-y-2">
        <p className="font-semibold">Falta conectar la base de datos</p>
        <p className="text-sm text-slate-600">
          Crea el archivo <code>.env.local</code> a partir de <code>.env.example</code> con la URL y la clave
          de tu proyecto de Supabase, y vuelve a arrancar la app. Los pasos están en el README.
        </p>
      </div>
    </main>
  );
}
