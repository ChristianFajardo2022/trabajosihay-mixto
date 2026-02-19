"use client";

import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/clientApp";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import Link from "next/link";

export default function EmpresasPage() {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filtros (cliente)
  const [qText, setQText] = useState("");
  const [country, setCountry] = useState("");
  const [industry, setIndustry] = useState("");

  const load = async (more = false) => {
    setLoading(true);
    try {
      const base = collection(db, "empleadores_publico");
      let q = query(base, orderBy("createdAt", "desc"), limit(50));
      // Nota: si quieres filtros server-side, se pueden añadir .where(...) aquí
      // pero ten en cuenta índices compuestos y limitaciones de Firestore.

      const snap = await getDocs(q);
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setItems(docs);
      setCursor(snap.docs[snap.docs.length - 1] || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      const byText = qText
        ? (it.localizedName || "")
            .toLowerCase()
            .includes(qText.toLowerCase()) ||
          (it.description || "").toLowerCase().includes(qText.toLowerCase())
        : true;
      const byCountry = country
        ? (it.headquarters?.country || "").toLowerCase() ===
          country.toLowerCase()
        : true;
      const byIndustry = industry
        ? (it.industries || [])
            .map((s) => s.toLowerCase())
            .includes(industry.toLowerCase())
        : true;
      return byText && byCountry && byIndustry;
    });
  }, [items, qText, country, industry]);

  return (
    <div className="p-4 md:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Empresas</h1>

      {/* Filtros */}
      <div className="grid md:grid-cols-3 gap-3">
        <input
          className="border rounded px-2 py-1"
          placeholder="Buscar por nombre o descripción"
          value={qText}
          onChange={(e) => setQText(e.target.value)}
        />
        <input
          className="border rounded px-2 py-1"
          placeholder="País (ISO)"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        />
        <input
          className="border rounded px-2 py-1"
          placeholder="Industria (ej. Software Development)"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
        />
      </div>

      {/* Lista */}
      {loading ? (
        <p>Cargando...</p>
      ) : filtered.length === 0 ? (
        <p>No hay resultados.</p>
      ) : (
        <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((e) => (
            <li key={e.id}>
              <Link
                href={
                  e.vanityName ? `/empresas/${e.vanityName}` : `/empresas/${e.id}`
                }
                className="block border rounded p-4 space-y-2 hover:shadow-md transition"
              >
                <div className="flex items-center gap-3">
                  {e.logoUrl ? (
                    
                    <img src={e.logoUrl} alt="" className="w-10 h-10 rounded" />
                  ) : (
                    <div className="w-10 h-10 bg-gray-200 rounded" />
                  )}
                  <div>
                    <h3 className="font-semibold">
                      {e.localizedName || "Sin nombre"}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {e.headquarters?.city} {e.headquarters?.country}
                    </p>
                  </div>
                </div>
                <p className="text-sm line-clamp-3">{e.description}</p>
                <div className="flex flex-wrap gap-2">
                  {(e.industries || []).slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className="text-xs bg-gray-100 px-2 py-0.5 rounded-full"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
