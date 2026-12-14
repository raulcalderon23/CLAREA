"use client";

import Link from "next/link";
import { useActionState } from "react";
import { pedirPiloto } from "./acciones";

export function FormularioPiloto() {
  const [estado, accion, enviando] = useActionState(pedirPiloto, undefined);
  if (estado?.ok) {
    return (
      <div className="tarjeta text-center">
        <p className="text-lg font-semibold">¡Gracias! 🙌</p>
        <p className="text-slate-600">Te escribimos en unos días para enseñártelo y ver si encaja.</p>
      </div>
    );
  }
  return (
    <form action={accion} className="tarjeta space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="nombre">Tu nombre</label>
          <input className="campo" id="nombre" name="nombre" autoComplete="name" required />
        </div>
        <div>
          <label className="etiqueta" htmlFor="empresa">Empresa</label>
          <input className="campo" id="empresa" name="empresa" autoComplete="organization" />
        </div>
        <div>
          <label className="etiqueta" htmlFor="contacto">Teléfono o email</label>
          <input className="campo" id="contacto" name="contacto" required />
        </div>
        <div>
          <label className="etiqueta" htmlFor="municipio">Zona</label>
          <input className="campo" id="municipio" name="municipio" placeholder="Dénia, Marbella…" />
        </div>
      </div>
      <div>
        <label className="etiqueta" htmlFor="piscinas">¿Cuántas piscinas lleváis?</label>
        <select className="campo" id="piscinas" name="piscinas" defaultValue="">
          <option value="">—</option>
          <option>Menos de 30</option>
          <option>30 a 100</option>
          <option>100 a 300</option>
          <option>Más de 300</option>
        </select>
      </div>
      <div>
        <label className="etiqueta" htmlFor="mensaje">¿Algo más? (opcional)</label>
        <textarea className="campo" id="mensaje" name="mensaje" rows={3} placeholder="Cómo os organizáis ahora, qué os quita más tiempo…" />
      </div>
      {/* Trampa para robots: oculta a las personas */}
      <input type="text" name="web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="acepto" required className="mt-0.5 h-5 w-5 accent-marca" />
        <span>
          Acepto que Clarea use estos datos para contactarme sobre el piloto (
          <Link href="/legal/privacidad" className="text-marca underline">privacidad</Link>).
        </span>
      </label>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Enviando…" : "Quiero probarlo gratis"}
      </button>
    </form>
  );
}
