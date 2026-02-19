// components/single-job/ApplicationCV.jsx
"use client";

import { useState, useEffect } from "react";
import { CircleCheckBig } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { createFinalApplication } from "@/lib/actions/job/applicationActions";
import { removeInterviewFlags } from "@/lib/utils/helpers/helpers";
import { toPlain } from "@/lib/utils/helpers/toPlain";
import { LoadingIndicator } from "@/components/ui/LoadingIndicator";
import { AccessApplication } from "./AccessApplication";
import { ApplicationCompleteCv } from "./ApplicaTionCompleteCv";

export const ApplicationCV = ({ job, interviewHistory }) => {
  const [flowState, setFlowState] = useState("loading"); // loading, auth, needs_cv, ready_to_apply, submitted
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, cvStatus, refreshCVStatus } = useAuthStore();

  // Llama a refresh cuando haya usuario y aún no esté chequeado
  useEffect(() => {
    if (user && !cvStatus.checked) {
      (async () => {
        await refreshCVStatus();
      })();
    }
  }, [user, cvStatus.checked, refreshCVStatus]);

  // Decide el estado del flujo basado en cvStatus
  useEffect(() => {
    if (!user) {
      setFlowState("auth");
      return;
    }
    if (!cvStatus.checked) {
      setFlowState("loading");
      return;
    }
    setFlowState(cvStatus.complete ? "ready_to_apply" : "needs_cv");
  }, [user, cvStatus.checked, cvStatus.complete]);

  const handleFinalSubmit = async () => {
    if (!user || !cvStatus.complete || !cvStatus.publicProfile) {
      setFlowState("needs_cv");
      return;
    }

    const cvComplete =
      typeof toPlain === "function"
        ? toPlain(cvStatus.publicProfile)
        : cvStatus.publicProfile;

    setIsSubmitting(true);
    try {
      await createFinalApplication({
        jobId: job.id,
        userId: user.uid,
        interviewHistory,
        extractedCvData: cvComplete,
      });

      // limpia flags de entrevista para este job/usuario
      removeInterviewFlags(job?.id, user?.uid);

      setFlowState("submitted");
    } catch (error) {
      console.error("Error al postular:", error);
      setIsSubmitting(false);
    }
  };

  const renderContent = () => {
    switch (flowState) {
      case "loading":
        return (
          <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center">
            <LoadingIndicator /> Verificando tu perfil...
          </div>
        );
      case "auth":
        return <AccessApplication />;
      case "needs_cv":
        return (
          <ApplicationCompleteCv
            onCvUpdateSuccess={async () => {
              const res = await refreshCVStatus();
              setFlowState(res.complete ? "ready_to_apply" : "needs_cv");
            }}
          />
        );
      case "ready_to_apply":
        return (
          <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center">
            <h3 className="font-bold text-lg mb-2 text-foregroundLigth">
              ¡Todo Listo!
            </h3>
            <p className="text-foregroundLigth mb-6 text-md">
              Tu perfil está completo. ¿Deseas enviar tu postulación para el
              puesto de <strong>{job.title}</strong> ahora?
            </p>
            <button
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
              className="btn-primary"
            >
              {isSubmitting ? "Enviando..." : "Confirmar y Postular"}
            </button>
          </div>
        );
      case "submitted":
        return (
          <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center">
            <CircleCheckBig className={"text-confirm"} size={52} />
            <p className="font-semibold text-lg text-foregroundLigth">
              ¡Postulación enviada con éxito!
            </p>
            <p className="text-md text-md">ya Puedes cerrar esta ventana</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-0 md:p-4 w-full flex flex-col justify-between items-center mx-auto md:h-[39.6875rem] h-[42rem]">
      {renderContent()}
    </div>
  );
};
