export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** true cuando las variables de Supabase están puestas. */
export const supabaseConfigurado = Boolean(SUPABASE_URL && SUPABASE_KEY);
