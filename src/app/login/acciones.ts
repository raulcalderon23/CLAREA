"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoFormulario = { error?: string; aviso?: string } | undefined;

export async function entrar(_: EstadoFormulario, form: FormData): Promise<EstadoFormulario> {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error?.code === "email_not_confirmed")
    return { error: "Falta confirmar el email: abre el enlace que te enviamos al registrarte." };
  if (error) return { error: "Email o contraseña incorrectos." };
  redirect("/"); // cada uno a su app (jefe o técnico)
}

export async function registrarse(_: EstadoFormulario, form: FormData): Promise<EstadoFormulario> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email: String(form.get("email") ?? "").trim(),
    password,
  });
  if (error) return { error: "No se pudo crear la cuenta: " + error.message };
  // Si Supabase pide confirmar el email, aún no hay sesión.
  if (!data.session) return { aviso: "Te hemos enviado un email para confirmar la cuenta. Después, entra aquí." };
  redirect("/bienvenida");
}
