import Link from "next/link";

export default function LayoutLegal({ children }: LayoutProps<"/legal">) {
  return (
    <div className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-6">
      <Link href="/" className="text-2xl font-bold text-marca">Clarea</Link>
      <article className="space-y-3 text-sm leading-relaxed text-slate-700 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-slate-900 [&_h2]:pt-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </article>
    </div>
  );
}
