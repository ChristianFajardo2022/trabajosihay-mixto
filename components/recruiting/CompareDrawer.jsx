import React from "react";
import PropTypes from "prop-types";
import { setDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/clientApp"; // Asegúrate de tener esta importación para usar Firestore

export default function CompareDrawer({ open, onClose, data = [] }) {
  if (!open) return null;

  // Función para guardar la comparación en Firestore
  const saveComparison = async () => {
    try {
      const comparisonRef = doc(collection(db, "comparisons")); // Puedes crear una colección "comparisons" para guardar estas comparaciones
      const comparisonData = {
        candidates: data.map(c => ({
          id: c.id,
          name: c.name,
          aiScore: c.aiScore,
          status: c.status,
          headline: c.headline,
          city: c.city,
          expYears: c.expYears,
        })),
        createdAt: serverTimestamp(),
      };
      await setDoc(comparisonRef, comparisonData);
      console.log("Comparación guardada con éxito");
    } catch (error) {
      console.error("Error al guardar la comparación:", error);
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Drawer */}
      <div className="absolute right-0 top-0 h-full w-full max-w-4xl bg-neutral-900 border-l border-white/10 shadow-2xl p-4 overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Comparar candidatos</h2>
          <button
            className="px-3 py-1 text-sm rounded border border-white/15 hover:bg-white/10"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
        {data.length < 2 ? (
          <div className="text-sm opacity-70">
            Selecciona al menos 2 candidatos para comparar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-white/10 rounded">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left border-b border-white/10">
                    Campo
                  </th>
                  {data.map((c) => (
                    <th
                      key={c.id}
                      className="px-3 py-2 text-left border-b border-white/10"
                    >
                      {c.name}
                      {c.aiScore != null && (
                        <span className="ml-2 text-xs rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5">
                          AI {c.aiScore}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["Headline", (c) => c.headline || "—"],
                  ["Ciudad", (c) => c.city || "—"],
                  ["Años experiencia", (c) => (c.expYears ?? "—")],
                  [
                    "Skills (top 8)",
                    (c) =>
                      Array.isArray(c.skills) && c.skills.length
                        ? c.skills.slice(0, 8).join(", ")
                        : "—",
                  ],
                  ["Estado", (c) => c.status || "—"],
                ].map(([label, getter]) => (
                  <tr key={label} className="border-t border-white/10">
                    <td className="px-3 py-2 font-medium">{label}</td>
                    {data.map((c) => (
                      <td key={c.id} className="px-3 py-2 align-top whitespace-pre-wrap">
                        {String(getter(c))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <button
            className="px-4 py-2 text-sm rounded bg-blue-500 text-white hover:bg-blue-600"
            onClick={saveComparison} // Guardar comparación
          >
            Guardar Comparación
          </button>
        </div>
      </div>
    </div>
  );
}

CompareDrawer.propTypes = {
  open: PropTypes.bool,
  onClose: PropTypes.func,
  data: PropTypes.array, // [{ id, name, headline, city, expYears, aiScore, skills, status }]
};
