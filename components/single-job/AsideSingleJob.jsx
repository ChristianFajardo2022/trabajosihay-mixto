import Link from "next/link";

export const AsideSingleJob = ({ recent }) => {
  return (
    <aside className="md:col-span-4 lg:col-span-3">
      <div className="sticky top-4 space-y-3">
        <h2 className="text-lg font-semibold">Ofertas recientes</h2>
        <ul className="space-y-2">
          {recent.map((r) => (
            <li
              key={r.id}
              className="rounded-lg border border-white/10 hover:border-white/20 transition"
            >
              <Link href={`/empleos/${r.slug}`} className="block p-3">
                <div className="font-medium leading-tight">{r.title}</div>
                <div className="text-xs opacity-70">
                  {r.companyName}
                  {r.location?.city ? ` · ${r.location.city}` : ""}{" "}
                  {r.location?.countryCode ?? ""}
                </div>
              </Link>
            </li>
          ))}
          {!recent.length && (
            <li className="text-sm opacity-60">
              No hay más ofertas por ahora.
            </li>
          )}
        </ul>
        <Link
          href="/empleos"
          className="inline-block text-sm underline hover:no-underline"
        >
          Ver todas las ofertas
        </Link>
      </div>
    </aside>
  );
};
