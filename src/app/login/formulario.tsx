"use client";

import { useActionState, useState } from "react";
import { entrar, registrarse } from "./acciones";

export function FormularioLogin({ invitado = false }: { invitado?: boolean }) {
  const [modo, setModo] = useState<"entrar" | "registro">(invitado ? "registro" : "entrar");
  const [estado, accion, enviando] = useActionState(modo === "entrar" ? entrar : registrarse, undefined);

  return (
    <form action={accion} className="tarjeta space-y-4">
      <div>
        <label className="etiqueta" htmlFor="email">Email</label>
        <input className="campo" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="etiqueta" htmlFor="password">Contraseña</label>
        <input
          className="campo"
          id="password"
          name="password"
          type="password"
          autoComplete={modo === "entrar" ? "current-password" : "new-password"}
          required
        />
      </div>
      {estado?.error && <p className="text-sm text-red-600">{estado.error}</p>}
      {estado?.aviso && <p className="text-sm text-emerald-700">{estado.aviso}</p>}
      <button className="boton w-full" disabled={enviando}>
        {enviando ? "Un momento…" : modo === "entrar" ? "Entrar" : "Crear cuenta"}
      </button>
      <button
        type="button"
        className="w-full text-sm text-marca"
        onClick={() => setModo(modo === "entrar" ? "registro" : "entrar")}
      >
        {modo === "entrar" ? "¿No tienes cuenta? Crear una" : "Ya tengo cuenta, entrar"}
      </button>
    </form>
  );
}
