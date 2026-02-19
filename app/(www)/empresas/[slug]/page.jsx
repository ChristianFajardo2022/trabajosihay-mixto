"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { db } from "@/lib/firebase/clientApp";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";

export default function EmpresaBySlugPage() {
  const { slug } = useParams();
  const [uid, setUid] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // 1) resolver slug -> uid
        const idxRef = doc(db, "empresa_slugs", String(slug));
        const idx = await getDoc(idxRef);
        if (!alive) return;
        if (!idx.exists()) {
          setNotFound(true);
          return;
        }
        const u = idx.data().uid;
        setUid(u);

        // 2) traer perfil público
        const pubRef = doc(db, "empleadores_publico", u);
        const snap = await getDoc(pubRef);
        if (!alive) return;
        if (!snap.exists()) {
          setNotFound(true);
          return;
        }
        setData({ id: snap.id, ...snap.data() });
      } catch (e) {
        console.error("[EmpresaBySlugPage] error:", e);
        setNotFound(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="p-6">
        <p>Cargando…</p>
      </div>
    );
  }
  if (notFound || !data) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">Empresa no encontrada</h1>
        <Link href="/empresas" className="text-blue-600 underline">
          Volver a empresas
        </Link>
      </div>
    );
  }

  const HQ = data.headquarters || {};
  const industries = data.industries || [];
  const specialties = data.specialties || [];

  return (
    <div className="p-6 space-y-6">
      <header className="flex items-center gap-4">
        {data.logoUrl ? (
          <img src={data.logoUrl} alt="" className="w-16 h-16 rounded" />
        ) : (
          <div className="w-16 h-16 bg-gray-200 rounded" />
        )}
        <div>
          <h1 className="text-2xl font-bold">
            {data.localizedName || "Sin nombre"}
          </h1>
          <p className="text-gray-600">
            {HQ.city ? `${HQ.city}` : ""} {HQ.country ? `• ${HQ.country}` : ""}
          </p>
          {data.websiteUrl && (
            <a
              href={data.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline text-sm"
            >
              {data.websiteUrl}
            </a>
          )}
        </div>
      </header>

      {data.description && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Acerca de</h2>
          <p className="text-gray-800 whitespace-pre-line">
            {data.description}
          </p>
        </section>
      )}

      <section className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h3 className="font-semibold">Industrias</h3>
          {industries.length ? (
            <div className="flex flex-wrap gap-2">
              {industries.map((s) => (
                <span
                  key={s}
                  className="text-xs bg-gray-100 px-2 py-0.5 rounded-full"
                >
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-600">Sin datos</p>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">Especialidades</h3>
          {specialties.length ? (
            <div className="flex flex-wrap gap-2">
              {specialties.map((s) => (
                <span
                  key={s}
                  className="text-xs bg-gray-100 px-2 py-0.5 rounded-full"
                >
                  {s}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-600">Sin datos</p>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">Sede principal</h3>
          <p className="text-sm text-gray-700">
            {HQ.line1 || "-"}
            {HQ.city ? `, ${HQ.city}` : ""}
            {HQ.geographicArea ? `, ${HQ.geographicArea}` : ""}
            {HQ.postalCode ? `, ${HQ.postalCode}` : ""}
            {HQ.country ? `, ${HQ.country}` : ""}
          </p>
        </div>
      </section>

      <div>
        <Link href="/empresas" className="text-blue-600 underline">
          ← Volver a empresas
        </Link>
      </div>
    </div>
  );
}
