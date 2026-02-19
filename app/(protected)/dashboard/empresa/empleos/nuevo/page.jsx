"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { JobCreationModeSelector } from "@/components/jobs/JobCreationModeSelector";
import { JobIaComposer } from "@/components/jobs/JobIaComposer";
import { JobFormComposer } from "@/components/jobs/JobFormComposer";

export default function NuevaOfertaPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuthStore();
  const [mode, setMode] = useState(null); // "ia" | "form" | null

  useEffect(() => {
    if (!loading) {
      if (!user) router.replace("/auth/login");
      else if (profile?.role !== "empleador") {
        router.replace("/dashboard");
      }
    }
  }, [user, profile, loading, router]);

  if (loading || !user || profile?.role !== "empleador") {
    return <div className="p-6">Cargando...</div>;
  }

  const employer = {
    uid: user.uid,
    displayName: user.displayName ?? profile?.displayName ?? null,
    companyName: profile?.companyName ?? null,
  };

  const handleCreated = () => {
    router.replace("/dashboard/empresa/empleos");
  };

  return (
    <main className="text-foreground">
      <div className="mx-auto max-w-4xl p-0">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-semibold md:text-3xl">Nueva oferta de empleo</h1>
          {mode && (
            <button
              type="button"
              onClick={() => setMode(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-foreground/20 px-3 py-1.5 text-sm hover:bg-foreground/5"
            >
              <ArrowLeft size={14} />
              Volver
            </button>
          )}
        </div>

        {!mode && <JobCreationModeSelector onSelect={setMode} />}

        {mode === "ia" && <JobIaComposer employer={employer} onCreated={handleCreated} />}

        {mode === "form" && (
          <JobFormComposer employer={employer} onCreated={handleCreated} />
        )}
      </div>
    </main>
  );
}
