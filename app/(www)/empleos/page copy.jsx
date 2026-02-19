"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listJobs, listRecentJobs } from "@/lib/firestore/jobs";

const FilterBar = ({ onChange }) => {
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("");
  const [type, setType] = useState("");
  const [workplace, setWorkplace] = useState("");

  const doSearch = () =>
    onChange({
      qText: q,
      countryCode: country || null,
      employmentType: type || null,
      workplaceType: workplace || null,
    });

  return (
    <div className="grid md:grid-cols-4 gap-3 mb-4">
      <input
        className="border rounded p-2"
        placeholder="Buscar por título, empresa o skill"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && doSearch()}
      />
      <input
        className="border rounded p-2"
        placeholder="País (ISO-2)"
        value={country}
        onChange={(e) => setCountry(e.target.value.toUpperCase())}
      />
      <select
        className="border rounded p-2"
        value={type}
        onChange={(e) => setType(e.target.value)}
      >
        <option value="">Tipo</option>
        <option value="FULL_TIME">Tiempo completo</option>
        <option value="PART_TIME">Medio tiempo</option>
        <option value="CONTRACT">Contrato</option>
        <option value="INTERNSHIP">Prácticas</option>
      </select>
      <select
        className="border rounded p-2"
        value={workplace}
        onChange={(e) => setWorkplace(e.target.value)}
      >
        <option value="">Modalidad</option>
        <option value="ON_SITE">Presencial</option>
        <option value="HYBRID">Híbrido</option>
        <option value="REMOTE">Remoto</option>
      </select>
      <button
        className="md:col-span-4 bg-black text-white rounded p-2"
        onClick={doSearch}
      >
        Filtrar
      </button>
    </div>
  );
};

export default function EmpleosPage() {
  const [jobs, setJobs] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  async function load(params = {}) {
    setLoading(true);
    setErr("");
    try {
      const rows = await listJobs(params);
      setJobs(rows);
      const rec = await listRecentJobs({});
      setRecent(rec);
    } catch (e) {
      console.error("[/empleos] error:", e);
      setErr(e?.message || "Error cargando ofertas.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load({});
  }, []);

  return (
    <main className="min-h-screen max-w-6xl mx-auto p-4 grid md:grid-cols-3 gap-6">
      <section className="md:col-span-2">
        <h1 className="text-2xl font-bold mb-2">Empleos</h1>
        <FilterBar onChange={load} />
        {loading && <p>Cargando ofertas…</p>}
        {err && (
          <p className="text-sm text-red-600 mb-3">
            {err}
          </p>
        )}
        {!loading && !jobs.length && <p>No hay resultados.</p>}

        <ul className="space-y-3">
          {jobs.map((j) => (
            <li key={j.id} className="border rounded p-4 hover:shadow">
              <Link href={`/empleos/${j.slug}`} className="block">
                <h3 className="font-semibold">{j.title}</h3>
                <p className="text-sm text-gray-600">
                  {j.companyName} • {j?.location?.city ?? j?.location?.countryCode ?? "—"}
                </p>
                <p className="text-sm mt-2 line-clamp-2">{j.description}</p>
                <div className="mt-2 flex gap-2 flex-wrap">
                  {(j.skills ?? []).slice(0, 4).map((s) => (
                    <span key={s} className="text-xs border rounded px-2 py-1">
                      {s}
                    </span>
                  ))}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <aside className="md:col-span-1">
        <h2 className="font-semibold mb-2">Recientes</h2>
        <ul className="space-y-2">
          {recent.map((j) => (
            <li key={j.id} className="border rounded p-3 hover:shadow">
              <Link href={`/empleos/${j.slug}`} className="block">
                <p className="font-medium">{j.title}</p>
                <p className="text-xs text-gray-600">{j.companyName}</p>
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </main>
  );
}
