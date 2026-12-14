"use client";

import { useRef, useState, useTransition } from "react";
import type { MensajeChat } from "@/lib/ia";
import { preguntarGuia } from "./acciones";

const EJEMPLOS = ["El agua está verde, ¿qué hago?", "pH 7,9 y cloro 0,3: ¿qué echo primero?", "¿Cada cuánto hago contralavado?"];

/** Chat con la IA para dudas del agua (solo si la IA está activada). */
export function ChatGuia() {
  const [mensajes, setMensajes] = useState<MensajeChat[]>([]);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pensando, empezar] = useTransition();
  const final = useRef<HTMLDivElement>(null);

  const enviar = (pregunta: string) => {
    const limpia = pregunta.trim();
    if (!limpia || pensando) return;
    const nuevos: MensajeChat[] = [...mensajes, { rol: "usuario", texto: limpia }];
    setMensajes(nuevos);
    setTexto("");
    setError(null);
    empezar(async () => {
      const r = await preguntarGuia(nuevos);
      if (r.ok) setMensajes([...nuevos, { rol: "ia", texto: r.datos }]);
      else setError(r.error);
      requestAnimationFrame(() => final.current?.scrollIntoView({ behavior: "smooth", block: "end" }));
    });
  };

  return (
    <section className="tarjeta space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">💬 Pregunta a la IA</h2>
        {mensajes.length > 0 && (
          <button type="button" className="text-sm text-slate-500 underline" onClick={() => setMensajes([])}>
            Empezar de nuevo
          </button>
        )}
      </div>

      {mensajes.length === 0 ? (
        <div className="flex flex-wrap gap-2">
          {EJEMPLOS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => enviar(e)}
              className="rounded-full bg-cyan-50 px-3 py-1 text-left text-sm text-marca ring-1 ring-cyan-200"
            >
              {e}
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {mensajes.map((m, i) => (
            <p
              key={i}
              className={`whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
                m.rol === "usuario" ? "ml-8 bg-marca text-white" : "mr-8 bg-slate-100 text-slate-900"
              }`}
            >
              {m.texto}
            </p>
          ))}
          {pensando && <p className="mr-8 rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-500">Pensando…</p>}
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          enviar(texto);
        }}
      >
        <input
          className="campo flex-1"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escribe tu duda…"
          aria-label="Tu pregunta"
          maxLength={2000}
        />
        <button className="boton px-4" disabled={pensando || !texto.trim()}>
          Enviar
        </button>
      </form>
      <p className="text-xs text-slate-500">Respuestas orientativas: manda la ficha del producto. Necesita cobertura.</p>
      <div ref={final} />
    </section>
  );
}
