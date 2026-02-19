import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { updateApplicationStatus } from "@/lib/firestore/jobs"; // Importa la función para actualizar el estado

const OPTIONS = [
  { value: "APPLIED", label: "Aplicado" },
  { value: "IN_REVIEW", label: "En revisión" },
  { value: "SHORTLISTED", label: "Preseleccionado" },
  { value: "REJECTED", label: "Rechazado" },
  { value: "HIRED", label: "Contratado" },
];

export default function DecisionModal({
  open,
  onClose,
  candidate,
  defaultStatus = "IN_REVIEW",
  onConfirm,
  suggestion, // { status: 'SHORTLISTED', reason: 'High AI score…' } opcional
}) {
  const [status, setStatus] = useState(defaultStatus);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setStatus(defaultStatus);
      setNote("");
    }
  }, [open, defaultStatus]);

  if (!open) return null;

  // Función para guardar la decisión en Firestore
  const handleConfirm = async () => {
    if (onConfirm) {
      // Actualiza el estado del candidato en Firestore
      await updateApplicationStatus(candidate.id, status);

      // Llamada para confirmar con el nuevo estado y la nota interna
      onConfirm({ status, note, candidateId: candidate?.id });
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Modal */}
      <div className="absolute left-1/2 top-1/2 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Decisión sobre el candidato</h3>
          <button
            className="text-xs px-2 py-1 rounded border border-white/15 hover:bg-white/10"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
        {candidate && (
          <div className="mt-3 p-3 rounded-lg border border-white/10">
            <div className="font-medium">{candidate.name || "—"}</div>
            <div className="text-xs opacity-70">
              {candidate.headline || "—"}
            </div>
            <div className="text-xs mt-1">
              AI Score:{" "}
              <span className="font-semibold">{candidate.aiScore ?? "—"}</span>
            </div>
          </div>
        )}
        {suggestion && (
          <div className="mt-3 p-3 rounded-lg border border-emerald-400/40 bg-emerald-500/10">
            <div className="text-sm">
              <span className="font-semibold">Sugerencia IA: </span>
              {suggestion.status}
            </div>
            {suggestion.reason && (
              <div className="text-xs opacity-80 mt-1">{suggestion.reason}</div>
            )}
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 gap-3">
          <div>
            <label className="text-xs opacity-70">Nuevo estado</label>
            <select
              className="w-full mt-1 px-3 py-2 rounded border border-white/15 bg-transparent"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs opacity-70">Nota interna (opcional)</label>
            <textarea
              rows={4}
              className="w-full mt-1 px-3 py-2 rounded border border-white/15 bg-transparent"
              placeholder="¿Por qué tomaste esta decisión? (visible sólo para tu equipo)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            className="text-xs px-3 py-1.5 rounded border border-white/15 hover:bg-white/10"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            className="text-xs px-3 py-1.5 rounded border border-emerald-400/50 hover:bg-emerald-500/10"
            onClick={handleConfirm} // Confirmar la decisión y actualizar en Firestore
          >
            Guardar decisión
          </button>
        </div>
      </div>
    </div>
  );
}

DecisionModal.propTypes = {
  open: PropTypes.bool,
  onClose: PropTypes.func,
  candidate: PropTypes.object, // { id, name, headline, aiScore, ... }
  defaultStatus: PropTypes.string,
  onConfirm: PropTypes.func, // ({ status, note, candidateId }) => void
  suggestion: PropTypes.object, // { status, reason }
};
