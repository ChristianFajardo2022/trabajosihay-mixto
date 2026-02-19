// components/terms/TermsAndConsent.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { CardComun } from "../ui/CardComun";

export const TermsAndConsent = ({ job, user, setReadyToApply, onAccept }) => {
  const [checked, setChecked] = useState(false);

  const handleAcceptTerms = () => {
    const termsKey = `aiInterview:terms:${job?.id}:${user?.uid ?? "anon"}`;
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(termsKey, "1");
      }
    } catch {}
    if (typeof onAccept === "function") {
      onAccept();
    } else if (typeof setReadyToApply === "function") {
      setReadyToApply("CHECKING");
    }
  };

  return (
    <>
      <div className="size-full p-6 flex flex-col justify-center items-center">
        <div className="flex flex-col items-center justify-center space-x-2 w-full gap-2 mb-12">
          <h2 className="lg:text-5xl text-4xl font-extrabold text-foregroundLigth">
            #TrabajoSíHay
          </h2>
          <h3 className="text-base opacity-60 text-center">
            ¡Bienvenido al proceso de aplicación!
          </h3>
        </div>

        <div className="flex items-center gap-3 text-sm cursor-pointer select-none max-w-62">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="accent-current"
          />
          <span>
            Acepta los{" "}
            <Link
              href="/politicas"
              target="_blank"
              className="text-ancla hover:underline"
            >
              Términos
            </Link>{" "}
            y{" "}
            <Link
              href="/tratamiento-de-datos"
              target="_blank"
              className="text-ancla hover:underline"
            >
              Tratamiento de Datos
            </Link>{" "}
            para poder continuar
          </span>
        </div>

        <div className="mt-4 flex justify-start gap-4">
          <button
            onClick={handleAcceptTerms}
            disabled={!checked}
            className="btn-primary disabled:opacity-50"
          >
            Aceptar y continuar
          </button>
        </div>
      </div>
    </>
  );
};
