"use client";

import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { doc, getDoc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/clientApp";

export default function Scorecard({
  jobId,
  applicationId,
  rows = [],
  onChange,
  onRecommend,
}) {
  const [localRows, setLocalRows] = useState(rows);

  // Cargar en tiempo real desde Firestore
  useEffect(() => {
    if (!jobId || !applicationId) return;

    const ref = doc(db, "jobs", jobId, "applications", applicationId);

    // Suscripción en vivo
    const unsub = onSnapshot(ref, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (Array.isArray(data?.scorecard) && data.scorecard.length > 0) {
        setLocalRows(data.scorecard);
        onChange && onChange(data.scorecard);
      } else if (rows?.length) {
        // Si no hay scorecard en Firestore, dejamos el fallback de props
        setLocalRows(rows);
        onChange && onChange(rows);
      } else {
        setLocalRows([]);
      }
    });

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, applicationId]);

  // Si cambian las props "rows" externamente (y aún no hay datos en local), sincroniza
  useEffect(() => {
    if (!localRows?.length && rows?.length) {
      setLocalRows(rows);
      onChange && onChange(rows);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  // Cálculo del ponderado
  const total = useMemo(() => {
    const safeRows = Array.isArray(localRows) ? localRows : [];
    const weightSum = safeRows.reduce(
      (acc, r) => acc + (Number(r?.weight) || 0),
      0
    );
    const denom = weightSum === 0 ? 1 : weightSum;
    const weighted = Math.round(
      safeRows.reduce((acc, r) => {
        const w = (Number(r?.weight) || 0) / denom;
        const s = (Number(r?.score) || 0) / 100;
        return acc + w * s;
      }, 0) * 100
    );
    return { weighted, weightSum };
  }, [localRows]);

  // Helpers de edición
  const updateRow = (i, patch) => {
    const next = (localRows || []).map((r, idx) =>
      idx === i ? { ...r, ...patch } : r
    );
    setLocalRows(next);
    onChange && onChange(next);
  };

  const addRow = () => {
    const newRow = { competency: "Nueva competencia", weight: 0.1, score: 70 };
    const next = [...(localRows || []), newRow];
    setLocalRows(next);
    onChange && onChange(next);
  };

  const removeRow = (i) => {
    const next = (localRows || []).filter((_, idx) => idx !== i);
    setLocalRows(next);
    onChange && onChange(next);
  };

  // Guardar recomendación + scorecard en Firestore
  const handleRecommend = async () => {
    if (!jobId || !applicationId) return;
    const weightedScore = total.weighted;
    const recommendation =
      weightedScore >= 75 ? "SHORTLISTED" : weightedScore >= 55 ? "IN_REVIEW" : "REJECTED";

    const ref = doc(db, "jobs", jobId, "applications", applicationId);
    await updateDoc(ref, {
      scorecard: Array.isArray(localRows) ? localRows : [],
      recommendation,
      weightedScore,
      // Si quieres, puedes actualizar status aquí también:
      // status: recommendation,
    });

    onRecommend && onRecommend(localRows, { weightedScore, recommendation });
  };

  return (
    <div className="border border-white/10 rounded-lg p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold">Scorecard del candidato</h4>
        <div className="text-sm opacity-80">
          Ponderación total: {Number(total.weightSum || 0).toFixed(2)}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border border-white/10 rounded">
          <thead>
            <tr className="border-b border-white/10">
              <th className="px-2 py-2 text-left">Competencia</th>
              <th className="px-2 py-2 text-left">Peso (0–1)</th>
              <th className="px-2 py-2 text-left">Score (0–100)</th>
              <th className="px-2 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {(localRows || []).map((r, i) => (
              <tr key={i} className="border-b border-white/10">
                <td className="px-2 py-2">
                  <input
                    className="w-full px-2 py-1 rounded border border-white/15 bg-transparent"
                    value={r?.competency ?? ""}
                    onChange={(e) => updateRow(i, { competency: e.target.value })}
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    className="w-28 px-2 py-1 rounded border border-white/15 bg-transparent"
                    value={r?.weight ?? 0}
                    onChange={(e) =>
                      updateRow(i, { weight: clampNumber(e.target.value, 0, 1, 2) })
                    }
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="w-24 px-2 py-1 rounded border border-white/15 bg-transparent"
                    value={r?.score ?? 0}
                    onChange={(e) =>
                      updateRow(i, { score: clampNumber(e.target.value, 0, 100, 0) })
                    }
                  />
                </td>
                <td className="px-2 py-2 text-right">
                  <button
                    className="text-[11px] px-2 py-1 rounded border border-white/15 hover:bg-white/10"
                    onClick={() => removeRow(i)}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}

            <tr>
              <td colSpan={4} className="px-2 py-2">
                <button
                  className="text-[11px] px-2 py-1 rounded border border-white/15 hover:bg-white/10"
                  onClick={addRow}
                >
                  + Agregar competencia
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm">
          <span className="opacity-80">Score ponderado:</span>{" "}
          <span className="font-semibold">{total.weighted}</span>
        </div>
        <button
          className="text-xs px-3 py-1.5 rounded border border-emerald-400/50 hover:bg-emerald-500/10"
          onClick={handleRecommend}
        >
          Recomendar estado
        </button>
      </div>
    </div>
  );
}

Scorecard.propTypes = {
  jobId: PropTypes.string.isRequired,
  applicationId: PropTypes.string.isRequired,
  rows: PropTypes.array,
  onChange: PropTypes.func,
  onRecommend: PropTypes.func,
};

/* ----------------------- helpers ----------------------- */
function clampNumber(value, min, max, decimals = 0) {
  const n = Number(value);
  if (Number.isNaN(n)) return min;
  const clamped = Math.min(max, Math.max(min, n));
  // redondeo opcional
  if (decimals > 0) {
    const f = 10 ** decimals;
    return Math.round(clamped * f) / f;
  }
  return Math.round(clamped);
}
