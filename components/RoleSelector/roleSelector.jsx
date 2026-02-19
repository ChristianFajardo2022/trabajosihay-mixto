"use client";

import { useState } from "react";
import { useAuthStore } from "@/store/useAuthStore";

export default function RoleSelector() {
  const { completeRole, loading, lastAuthError } = useAuthStore();
  const [role, setRole] = useState("");
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    if (!role) {
      setError("Selecciona un rol para continuar.");
      return;
    }
    try {
      await completeRole(role); // el layout detecta el cambio y redirige
    } catch (err) {
      setError(err?.message || "No se pudo guardar el rol.");
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 border rounded-lg p-6">
      <h1 className="text-xl font-semibold">Selecciona tu rol</h1>

      <div className="space-y-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="role"
            value="empleador"
            checked={role === "empleador"}
            onChange={(e) => setRole(e.target.value)}
            disabled={loading}
          />
          <span>Quiero contratar (empleador)</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="role"
            value="candidato"
            checked={role === "candidato"}
            onChange={(e) => setRole(e.target.value)}
            disabled={loading}
          />
          <span>Busco empleo (candidato)</span>
        </label>
      </div>

      {(lastAuthError || error) && (
        <p className="text-cancelado text-sm">{lastAuthError || error}</p>
      )}

      <button
        type="submit"
        disabled={loading || !role}
        className="bg-black text-white px-4 py-2 rounded"
      >
        {loading ? "Guardando..." : "Continuar"}
      </button>
    </form>
  );
}
