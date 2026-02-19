// app/dashboard/persona/postulaciones/page.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/useAuthStore";
import { listMyApplications } from "@/lib/firestore/jobs";

function Badge({ status }) {
  const map = {
    APPLIED: "bg-white/10 text-white/90",
    IN_REVIEW: "bg-blue-500/15 text-blue-300",
    SHORTLISTED: "bg-emerald-500/15 text-emerald-300",
    REJECTED: "bg-rose-500/15 text-rose-300",
    HIRED: "bg-emerald-600/20 text-emerald-200",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs ${map[status] || "bg-white/10 text-white/80"}`}>
      {status}
    </span>
  );
}

export default function MyApplicationsPage() {
  const { user } = useAuthStore();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user?.uid) return;
      setLoading(true);
      const apps = await listMyApplications(user.uid);
      if (alive) setRows(apps);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [user?.uid]);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Mis postulaciones</h1>

      {loading ? (
        <div className="opacity-70 text-sm">Cargando…</div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-white/10 p-6 text-sm opacity-80">
          Aún no has aplicado a ninguna oferta.
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.id} className="rounded-lg border border-white/10 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link href={`/empleos/${a.jobSlug}`} className="font-semibold hover:underline">
                    {a.jobTitle ?? "Oferta"}
                  </Link>
                  <div className="text-xs opacity-70">{a.companyName ?? "Empresa"}</div>
                </div>
                <Badge status={a.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
