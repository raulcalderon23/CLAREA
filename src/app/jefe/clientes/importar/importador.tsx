"use client";

import Link from "next/link";
import { useState } from "react";
import { guardarClientes, leerClientes, type ClienteImportado } from "./acciones";

const TIPOS: Record<ClienteImportado["tipo"], string> = {
  particular: "Particular",
  comunidad: "Comunidad",
  hotel: "Hotel",
  otro: "Otro",
};

/** Pegar texto → la IA saca los clientes → revisar → guardar. */
export function Importador() {
  const [texto, setTexto] = useState("");
  const [clientes, setClientes] = useState<(ClienteImportado & { elegido: boolean })[] | null>(null);
  const [dudas, setDudas] = useState("");
  const [ocupado, setOcupado] = useState<"leer" | "guardar" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<number | null>(null);

  async function leer() {
    setError(null);
    setHecho(null);
    setOcupado("leer");
    try {
      const r = await leerClientes(texto);
      if (!r.ok) return setError(r.error);
      setClientes(r.datos.clientes.map((c) => ({ ...c, elegido: true })));
      setDudas(r.datos.dudas);
    } catch {
      setError("No se pudo leer. Revisa la cobertura y prueba otra vez.");
    } finally {
      setOcupado(null);
    }
  }

  async function guardar() {
    if (!clientes) return;
    setError(null);
    setOcupado("guardar");
    try {
      const elegidos: ClienteImportado[] = clientes
        .filter((c) => c.elegido)
        .map((c) => ({ ...c, elegido: undefined }));
      const r = await guardarClientes(elegidos);
      if (r.error) setError(`${r.creados ? `Se guardaron ${r.creados}. ` : ""}${r.error}`);
      else {
        setHecho(r.creados);
        setClientes(null);
        setTexto("");
      }
    } catch {
      setError("No se pudo guardar. Prueba otra vez.");
    } finally {
      setOcupado(null);
    }
  }

  const cambiar = (i: number, cambios: Partial<ClienteImportado & { elegido: boolean }>) =>
    setClientes((cs) => cs && cs.map((c, j) => (j === i ? { ...c, ...cambios } : c)));

  if (hecho !== null) {
    return (
      <div className="tarjeta space-y-3 text-center">
        <p className="text-lg font-semibold">✅ {hecho} clientes guardados</p>
        <Link href="/jefe/clientes" className="boton w-full bg-slate-900">
          Ver clientes
        </Link>
        <button type="button" className="text-sm underline" onClick={() => setHecho(null)}>
          Importar más
        </button>
      </div>
    );
  }

  if (clientes) {
    const n = clientes.filter((c) => c.elegido).length;
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-600">
          La IA ha encontrado {clientes.length} clientes. Revisa los nombres y quita los que no quieras.
        </p>
        {dudas && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">🤔 {dudas}</p>}
        <ul className="space-y-2">
          {clientes.map((c, i) => (
            <li key={i} className={`tarjeta space-y-2 ${c.elegido ? "" : "opacity-50"}`}>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  aria-label="Importar este cliente"
                  checked={c.elegido}
                  onChange={(e) => cambiar(i, { elegido: e.target.checked })}
                  className="h-6 w-6 shrink-0 accent-slate-900"
                />
                <input
                  className="campo py-2 font-semibold"
                  aria-label="Nombre"
                  value={c.nombre}
                  onChange={(e) => cambiar(i, { nombre: e.target.value })}
                />
              </div>
              <p className="text-sm text-slate-600">
                {TIPOS[c.tipo]}
                {[c.direccion, c.municipio].filter(Boolean).length ? ` · ${[c.direccion, c.municipio].filter(Boolean).join(", ")}` : ""}
                {c.telefono ? ` · 📞 ${c.telefono}` : ""}
                {c.email ? ` · ✉️ ${c.email}` : ""}
              </p>
              <p className="text-sm">
                {c.piscinas.map((p) => `🏊 ${p.nombre} (${p.desinfeccion}${p.volumen_m3 ? `, ${p.volumen_m3.toLocaleString("es-ES")} m³` : ""})`).join(" · ") ||
                  "🏊 Piscina"}
              </p>
              {c.notas && <p className="text-xs text-slate-500">📝 {c.notas}</p>}
            </li>
          ))}
        </ul>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="button" onClick={guardar} disabled={ocupado !== null || n === 0} className="boton w-full bg-slate-900 disabled:opacity-60">
          {ocupado === "guardar" ? "Guardando…" : `Guardar ${n} clientes`}
        </button>
        <button type="button" onClick={() => setClientes(null)} className="w-full text-sm underline">
          Volver al texto
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <textarea
        className="campo min-h-64 font-mono text-sm"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={"Pega aquí tu lista. Por ejemplo:\n\nComunidad Los Pinos – C/ Mayor 12, Dénia – 600 111 222 – piscina 12x6 sal\nHotel Mar Azul, Jávea, 2 piscinas (grande y niños), cloro\nJuan Pérez chalet Calpe 655 333 444"}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="button" onClick={leer} disabled={ocupado !== null || !texto.trim()} className="boton w-full bg-slate-900 disabled:opacity-60">
        {ocupado === "leer" ? "La IA está leyendo… (puede tardar un poco)" : "✨ Leer con IA"}
      </button>
    </div>
  );
}
