import Link from "next/link";

export type Miga = { texto: string; href?: string };

/** Ruta de dónde estás, como en un explorador de archivos: Clientes / Cliente / Piscina. */
export function Migas({ items }: { items: Miga[] }) {
  return (
    <nav aria-label="Estás en" className="-mb-2 overflow-hidden">
      <ol className="flex items-center gap-1 text-sm text-slate-500">
        {items.map((m, i) => {
          const ultima = i === items.length - 1;
          return (
            <li key={i} className={`flex min-w-0 items-center gap-1 ${ultima ? "shrink" : "shrink-0"}`}>
              {i > 0 && <span className="text-slate-300">/</span>}
              {m.href && !ultima ? (
                <Link href={m.href} className="max-w-36 truncate font-medium text-marca">
                  {m.texto}
                </Link>
              ) : (
                <span className="truncate font-medium text-slate-700" aria-current={ultima ? "page" : undefined}>
                  {m.texto}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
