import React from "react";
import PropTypes from "prop-types";
import { updateApplicationStatus } from "@/lib/firestore/jobs"; // Asumo que esta función está en ese archivo

export default function BulkActionsBar({
  count = 0,
  selectedApps = [],
  onShortlist,
  onReject,
  onRequestInfo,
}) {
  if (!count) return null;

  const handleShortlist = async () => {
    try {
      // Actualizar estado de las aplicaciones seleccionadas a "SHORTLISTED"
      for (let app of selectedApps) {
        await updateApplicationStatus(app.jobId, app.id, "SHORTLISTED");
      }
      onShortlist(); // Callback después de la acción
    } catch (error) {
      console.error("Error al preseleccionar postulantes:", error);
    }
  };

  const handleReject = async () => {
    try {
      // Actualizar estado de las aplicaciones seleccionadas a "REJECTED"
      for (let app of selectedApps) {
        await updateApplicationStatus(app.jobId, app.id, "REJECTED");
      }
      onReject(); // Callback después de la acción
    } catch (error) {
      console.error("Error al rechazar postulantes:", error);
    }
  };

  const handleRequestInfo = () => {
    onRequestInfo(); // Callback para pedir más info
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40">
      <div className="bg-neutral-900/90 backdrop-blur border border-white/15 rounded-2xl px-4 py-3 shadow-xl flex items-center gap-3">
        <div className="text-sm">
          {count} seleccionado{count > 1 ? "s" : ""}
        </div>
        <div className="h-5 w-px bg-white/10" />
        <button
          className="text-xs px-3 py-1.5 rounded border border-emerald-400/50 hover:bg-emerald-500/10"
          onClick={handleShortlist}
        >
          Preseleccionar
        </button>
        <button
          className="text-xs px-3 py-1.5 rounded border border-red-400/50 hover:bg-cancelado/10"
          onClick={handleReject}
        >
          Rechazar
        </button>
        <button
          className="text-xs px-3 py-1.5 rounded border border-white/25 hover:bg-white/10"
          onClick={handleRequestInfo}
        >
          Pedir más info
        </button>
      </div>
    </div>
  );
}

BulkActionsBar.propTypes = {
  count: PropTypes.number,
  selectedApps: PropTypes.array, // array de aplicaciones seleccionadas
  onShortlist: PropTypes.func,
  onReject: PropTypes.func,
  onRequestInfo: PropTypes.func,
};
