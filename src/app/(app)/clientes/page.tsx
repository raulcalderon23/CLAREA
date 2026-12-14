import { redirect } from "next/navigation";

// El técnico no tiene lista de clientes: llega a cada ficha desde sus visitas.
export default function Clientes() {
  redirect("/programa/hoy");
}
