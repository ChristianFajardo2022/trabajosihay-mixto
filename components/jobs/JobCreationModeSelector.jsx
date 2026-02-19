"use client";

import { Sparkles, FileText } from "lucide-react";

export function JobCreationModeSelector({ onSelect }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <button
        type="button"
        onClick={() => onSelect("ia")}
        className="group rounded-2xl border border-foregroundLigth/15 bg-backgroundLigth/40 p-6 text-left transition hover:border-yellowTH/50 hover:bg-yellowTH/10"
      >
        <div className="mb-4 inline-flex rounded-full border border-yellowTH/40 bg-yellowTH/20 p-2 text-yellowTH">
          <Sparkles size={18} />
        </div>
        <h2 className="text-xl font-semibold text-foregroundLigth">
          Crear con ayuda de la IA
        </h2>
        <p className="mt-2 text-sm text-foreground/80">
          Usa el flujo actual asistido para construir la oferta rapidamente.
        </p>
      </button>

      <button
        type="button"
        onClick={() => onSelect("form")}
        className="group rounded-2xl border border-foregroundLigth/15 bg-backgroundLigth/40 p-6 text-left transition hover:border-ancla/50 hover:bg-ancla/10"
      >
        <div className="mb-4 inline-flex rounded-full border border-ancla/40 bg-ancla/20 p-2 text-ancla">
          <FileText size={18} />
        </div>
        <h2 className="text-xl font-semibold text-foregroundLigth">
          Crear con estilo Form
        </h2>
        <p className="mt-2 text-sm text-foreground/80">
          Construye un formulario dinamico tipo Google Forms para la vacante.
        </p>
      </button>
    </div>
  );
}

