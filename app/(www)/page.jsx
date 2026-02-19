"use client";

import { useEffect, useState } from "react";
import { VacantesList } from "@/components/VacantesList";
import { listRecentJobs } from "@/lib/firestore/jobs";

export default function Home() {
  const [vacantes, setVacantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      setErr("");
      try {
        const rows = await listRecentJobs({ limitN: 6 });
        if (alive) setVacantes(rows);
      } catch (e) {
        if (alive) setErr(e?.message || "Error cargando ofertas.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto max-w-4xl py-12 sm:py-16 lg:py-20">
        <div className="mb-10 sm:mb-12">
          <span className="inline-flex items-center rounded-full border border-foreground/10 bg-backgroundLigth px-3 py-1 text-xs tracking-wide text-foreground/60">
            Ofertas verificadas
          </span>
          <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-5xl lg:text-4xl">
            Experimentamos con IA para encontrar el talento que buscas.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-foreground/60 sm:text-lg">
            Explora nuestras ofertas actuales y descubre los resultados que
            hemos logrado para nuestros candidatos.
          </p>
        </div>

        <h2 className="text-lg font-semibold tracking-wide">
          #Vacantes destacadas
        </h2>

        <div className="mt-5">
          {loading && <p className="text-foreground/60">Cargando ofertas…</p>}
          {err && <p className="text-sm text-foreground/60">{err}</p>}
          {!loading && !err && <VacantesList vacantes={vacantes} />}
        </div>
      </section>
    </main>
  );
}
