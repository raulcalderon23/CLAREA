"use client";

import Link from "next/link";
import { useActionState } from "react";
import { HORARIOS, TIPOS_CLIENTE, TRATAMIENTOS } from "@/lib/altas";
import { enviarAlta } from "./acciones";

/** Formulario que rellena el cliente final desde el enlace de su empresa. */
export function FormularioAlta({ codigo, empresa }: { codigo: string; empresa: string }) {
  const [estado, accion, enviando] = useActionState(enviarAlta.bind(null, codigo), undefined);

  if (estado?.ok) {
    return (
      <div className="tarjeta space-y-2 text-center">
        <p className="text-4xl" aria-hidden>✅</p>
        <p className="text-lg font-semibold">¡Recibido, gracias!</p>
        <p className="text-slate-600">{empresa} revisará tus datos y se pondrá en contacto contigo.</p>
      </div>
    );
  }

  return (
    <form action={accion} className="space-y-4">
      <fieldset className="tarjeta space-y-3">
        <legend className="px-1 font-semibold">1. Tus datos</legend>
        <div>
          <label className="etiqueta" htmlFor="nombre">Nombre (o nombre de la comunidad) *</label>
          <input className="campo" id="nombre" name="nombre" autoComplete="name" required maxLength={200} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="tipo">Eres…</label>
          <select className="campo" id="tipo" name="tipo" defaultValue="particular">
            {TIPOS_CLIENTE.map((t) => (
              <option key={t.valor} value={t.valor}>{t.texto}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="etiqueta" htmlFor="telefono">Teléfono</label>
            <input className="campo" id="telefono" name="telefono" type="tel" autoComplete="tel" maxLength={50} />
          </div>
          <div>
            <label className="etiqueta" htmlFor="email">Email (para los informes)</label>
            <input className="campo" id="email" name="email" type="email" autoComplete="email" maxLength={200} />
          </div>
        </div>
      </fieldset>

      <fieldset className="tarjeta space-y-3">
        <legend className="px-1 font-semibold">2. Dónde está la piscina</legend>
        <div>
          <label className="etiqueta" htmlFor="direccion">Dirección *</label>
          <input className="campo" id="direccion" name="direccion" autoComplete="street-address" required maxLength={300} placeholder="Calle, número, urbanización…" />
        </div>
        <div className="grid grid-cols-[1fr_8rem] gap-3">
          <div>
            <label className="etiqueta" htmlFor="municipio">Municipio</label>
            <input className="campo" id="municipio" name="municipio" autoComplete="address-level2" maxLength={200} />
          </div>
          <div>
            <label className="etiqueta" htmlFor="codigo_postal">C. postal</label>
            <input className="campo" id="codigo_postal" name="codigo_postal" inputMode="numeric" autoComplete="postal-code" maxLength={10} />
          </div>
        </div>
        <div>
          <label className="etiqueta" htmlFor="acceso">¿Cómo se entra?</label>
          <textarea className="campo" id="acceso" name="acceso" rows={2} maxLength={1000} placeholder="Llave en el buzón, código de la puerta, hay alguien en casa…" />
        </div>
        <label className="flex items-center gap-3 py-1">
          <input type="checkbox" name="mascotas" className="h-6 w-6 accent-marca" />
          Hay perro u otros animales sueltos
        </label>
        <div>
          <label className="etiqueta" htmlFor="horario">¿Cuándo prefieres que vengamos?</label>
          <select className="campo" id="horario" name="horario" defaultValue="">
            <option value="">—</option>
            {HORARIOS.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </div>
      </fieldset>

      <fieldset className="tarjeta space-y-3">
        <legend className="px-1 font-semibold">3. La piscina</legend>
        <p className="text-sm text-slate-600">Si no sabes algo, déjalo en blanco: lo miramos en la primera visita.</p>
        <div>
          <label className="etiqueta" htmlFor="volumen_m3">Volumen en m³ (si lo sabes)</label>
          <input className="campo" id="volumen_m3" name="volumen_m3" inputMode="decimal" placeholder="p. ej. 45" />
        </div>
        <div>
          <p className="etiqueta">Si no, las medidas aproximadas (metros)</p>
          <div className="grid grid-cols-3 gap-2">
            <input className="campo" name="largo" inputMode="decimal" placeholder="Largo" aria-label="Largo en metros" />
            <input className="campo" name="ancho" inputMode="decimal" placeholder="Ancho" aria-label="Ancho en metros" />
            <input className="campo" name="profundidad" inputMode="decimal" placeholder="Hondo" aria-label="Profundidad media en metros" />
          </div>
        </div>
        <div>
          <label className="etiqueta" htmlFor="desinfeccion">Tratamiento del agua</label>
          <select className="campo" id="desinfeccion" name="desinfeccion" defaultValue="no_se">
            {TRATAMIENTOS.map((t) => (
              <option key={t.valor} value={t.valor}>{t.texto}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-3 py-1">
          <input type="checkbox" name="cubierta" className="h-6 w-6 accent-marca" />
          Es interior o está cubierta
        </label>
        <div>
          <label className="etiqueta" htmlFor="comentarios">¿Algo más? (opcional)</label>
          <textarea className="campo" id="comentarios" name="comentarios" rows={3} maxLength={2000} placeholder="Agua verde, depuradora nueva, cada cuánto quieres el servicio…" />
        </div>
      </fieldset>

      {/* Trampa para robots: oculta a las personas */}
      <input type="text" name="web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <label className="tarjeta flex items-start gap-3 text-sm">
        <input type="checkbox" name="acepto" required className="mt-0.5 h-6 w-6 shrink-0 accent-marca" />
        <span>
          Acepto que {empresa} guarde estos datos para darme el servicio de mantenimiento. Se guardan en Clarea, su
          programa de gestión (<Link href="/legal/privacidad" className="text-marca underline">privacidad</Link>).
        </span>
      </label>

      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
