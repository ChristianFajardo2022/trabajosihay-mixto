// components/single-job/ApplicationAi.jsx
"use client";

import { useState, useEffect, useRef } from "react";
import {
  ArrowUpNarrowWide,
  BadgeCheck,
  BookCheck,
  CircleCheckBig,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { conductInterview } from "@/lib/gemini/geminiApplicationAction";
import { applyToJob, checkIfAlreadyApplied } from "@/lib/firestore/jobs";
import { useAuthStore } from "@/store/useAuthStore";
import { toPlain } from "@/lib/utils/helpers/toPlain";
import { LoadingAi } from "@/components/animations/LoadingAi";
import { QuestionRenderer } from "./PreguntasRender";
import { TermsAndConsent } from "../terms/TermsAndConsent";
import { LoadingIndicator } from "../ui/LoadingIndicator";
import { AccessApplication } from "./AccessApplication";
import { CardComun } from "../ui/CardComun";
import { Loading } from "../loaders/Loading";
import { CheckingStatus } from "./CheckingStatus";
import { createFinalApplication } from "@/lib/actions/job/applicationActions";

export const ApplicationAi = ({ job, closeModal }) => {
  const { user, profile, loading, cvStatus, refreshCVStatus } = useAuthStore();

  /**
   * STATES:
   * TERMS -> falta aceptar términos (SIEMPRE primero)
   * AUTH -> no hay usuario
   * CHECKING -> verificando "ya aplicó" (Carga con Loading)
   * ANALYSING -> transición con <CheckingStatus /> (5 segundos)
   * ALREADY_APPLIED -> ya aplicó
   * INTERVIEWING -> invitación a entrevista (nueva pantalla de bienvenida)
   * READY -> entrevista en curso
   */
  const [readyToApply, setReadyToApply] = useState("TERMS");
  const [conversation, setConversation] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [bootLoading, setBootLoading] = useState(false);
  const [isStartingInterview, setIsStartingInterview] = useState(false);
  const [error, setError] = useState(null);

  // --- Helpers Términos ---
  const termsKeyRef = useRef("");
  const anonKeyRef = useRef("");
  termsKeyRef.current = `aiInterview:terms:${job?.id}:${user?.uid ?? "anon"}`;
  anonKeyRef.current = `aiInterview:terms:${job?.id}:anon`;

  const readTermsAccepted = () => {
    if (typeof window === "undefined") return false;
    return (
      localStorage.getItem(termsKeyRef.current) === "1" ||
      localStorage.getItem(anonKeyRef.current) === "1"
    );
  };

  const [acceptedTerms, setAcceptedTerms] = useState(readTermsAccepted);

  const handleTermsAccepted = () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(termsKeyRef.current, "1");
        localStorage.setItem(anonKeyRef.current, "1");
      }
    } catch {}
    setAcceptedTerms(true);
  };

  // Guard para no re-ejecutar conductInterview
  const bootedFor = useRef(new Set());
  const bootKey = `${job?.id ?? "nojob"}::${user?.uid ?? "nouid"}`;

  // Función para iniciar la entrevista
  const handleStartInterview = async () => {
    setIsStartingInterview(true);
    setReadyToApply("READY");

    // Inicializar la primera pregunta si aún no existe
    if (!currentQuestion && !bootedFor.current.has(bootKey)) {
      bootedFor.current.add(bootKey);
      try {
        setBootLoading(true);
        const result = await conductInterview(
          toPlain(job),
          [],
          toPlain(profile)
        );
        setCurrentQuestion(result.success?.nextQuestion || result.success);
      } catch (e) {
        console.error("conductInterview error:", e);
        setError(e?.message || "Error iniciando la entrevista.");
      } finally {
        setBootLoading(false);
        setIsStartingInterview(false);
      }
    } else {
      setIsStartingInterview(false);
    }
  };

  // Función para aplicar sin entrevista
  const handleSkipInterview = async () => {
    const confirmed = window.confirm(
      "⚠️ ¿Estás seguro de que no deseas realizar la entrevista?\n\n" +
        "Si no completas la entrevista, es posible que tu aplicación no sea considerada con la misma prioridad por el empleador.\n\n" +
        "Realizar la entrevista aumenta significativamente tus posibilidades de éxito.\n\n" +
        "¿Deseas continuar sin la entrevista?"
    );

    if (!confirmed) {
      return; // Usuario decidió no omitir la entrevista
    }

    setIsStartingInterview(true);

    try {
      const applicationResult = await applyToJob({
        jobId: job.id,
        candidate: {
          uid: user.uid,
          displayName: user.displayName ?? null,
        },
        interviewHistory: [],
      });

      if (applicationResult.success) {
        // Mostrar estado de éxito
        setCurrentQuestion({
          type: "COMPLETED",
          message: "¡Aplicación enviada exitosamente!",
        });
        setReadyToApply("READY"); // Para mostrar el QuestionRenderer con el mensaje
      } else {
        alert(
          "Error al enviar la aplicación: " +
            (applicationResult.error || "Intenta de nuevo")
        );
      }
    } catch (error) {
      console.error("Error al aplicar sin entrevista:", error);
      alert(
        "Hubo un error al procesar tu aplicación. Por favor intenta de nuevo."
      );
    } finally {
      setIsStartingInterview(false);
    }
  };

  // (1) Refresca CV solo después de aceptar términos
  useEffect(() => {
    (async () => {
      if (acceptedTerms && user && !cvStatus.checked) {
        try {
          await refreshCVStatus();
        } catch (e) {
          console.error("refreshCVStatus error:", e);
        }
      }
    })();
  }, [acceptedTerms, user, cvStatus.checked, refreshCVStatus]);

  // (2) Orquestador del flujo principal (Verificación de aplicación)
  useEffect(() => {
    let ignore = false;

    const run = async () => {
      // A) Términos SIEMPRE primero
      if (!acceptedTerms) {
        if (readyToApply !== "TERMS") setReadyToApply("TERMS");
        return;
      }

      // B) Usuario
      if (!user) {
        if (readyToApply !== "AUTH") setReadyToApply("AUTH");
        return;
      }

      // C) CV status
      if (!cvStatus.checked) {
        return;
      }

      // D) Inicializar CHECKING si viene de otro estado válido
      if (readyToApply === "TERMS" || readyToApply === "AUTH") {
        if (cvStatus.checked && user && job?.id) {
          setReadyToApply("CHECKING");
        }
        return;
      }

      // E) ¿Ya aplicó? (Se ejecuta SOLO si estamos en CHECKING)
      if (job?.id && readyToApply === "CHECKING") {
        try {
          const hasApplied = await checkIfAlreadyApplied({
            jobId: job.id,
            userId: user.uid,
          });
          if (ignore) return;

          if (hasApplied) {
            setReadyToApply("ALREADY_APPLIED");
            return;
          }

          // Si no ha aplicado, pasar a ANALYSING para el retraso de 5s
          setReadyToApply("ANALYSING");
        } catch (e) {
          console.error("checkIfAlreadyApplied error:", e);

          // En caso de error en la verificación, pasar directamente a la entrevista
          setReadyToApply("INTERVIEWING");
        }
      }
    };

    run();
    return () => {
      ignore = true;
    };
  }, [acceptedTerms, user, job?.id, cvStatus.checked, readyToApply]);

  // (3) Orquestador del retraso de ANALYSING (NUEVO useEffect para la animación)
  useEffect(() => {
    let timer;

    if (readyToApply === "ANALYSING") {
      // El timeout se ejecuta SOLO cuando el estado es ANALYSING
      timer = setTimeout(() => {
        setReadyToApply("INTERVIEWING");
      }, 14000);
    }

    // Cleanup function: Limpia el timer si el componente se desmonta o el estado cambia
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [readyToApply]);

  const renderContent = () => {
    // TERMS
    if (!acceptedTerms || readyToApply === "TERMS") {
      return (
        <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center min-h-96">
          <TermsAndConsent
            job={job}
            loading={loading}
            user={user}
            onAccept={handleTermsAccepted}
            setReadyToApply={setReadyToApply}
          />
        </div>
      );
    }

    // AUTH
    if (readyToApply === "AUTH") {
      return <AccessApplication />;
    }

    // CHECKING (Muestra <Loading /> mientras verifica si ya aplicó)
    if (readyToApply === "CHECKING") {
      return (
        <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center min-h-96">
          <Loading />
        </div>
      );
    }

    // ANALYSING (Muestra <CheckingStatus /> por 5 segundos)
    if (readyToApply === "ANALYSING") {
      return (
        <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center min-h-96">
          <CheckingStatus />
        </div>
      );
    }

    // ALREADY APPLIED
    if (readyToApply === "ALREADY_APPLIED") {
      return (
        <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center min-h-96">
          <CircleCheckBig className="text-yellowTH" size={52} />
          <p className="font-semibold text-lg text-foregroundLigth">
            ¡Postulación enviada con éxito!
          </p>
          <p className="text-md">
            Ya has aplicado a esta vacante. <br /> ¡Te deseamos mucho éxito en
            el proceso!
          </p>
        </div>
      );
    }

    // INTERVIEWING - Invitación a la entrevista
    if (readyToApply === "INTERVIEWING") {
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full h-full max-w-xl flex flex-col gap-6 text-center justify-center items-center min-h-96 px-6 py-8 overflow-auto"
        >
          {/* Título */}
          <div className="space-y-2">
            <h3 className="font-bold text-2xl text-foregroundLigth">
              ¡Estás calificado para una entrevista!
            </h3>
            <p className="text-sm text-foreground max-w-md">
              Esta prueba online te permitirá demostrar tu experiencia y
              conocimientos. Las respuestas serán evaluadas para incrementar
              sustancialmente tu postulación.
            </p>
          </div>

          {/* Beneficios */}
          <div className="w-fit space-y-3">
            <div className="flex items-center justify-center gap-3 p-3 bg-backgroundLigth border border-foregroundLigth/10 rounded-lg ">
              <BadgeCheck />
              <div>
                <p className="font-semibold text-sm text-foregroundLigth">
                  Entrevista rápida y ágil
                </p>
                <p className="text-xs text-foreground">
                  Solo toma 5-10 minutos
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 p-3 bg-backgroundLigth border border-foregroundLigth/10 rounded-lg ">
              <BookCheck />
              <div>
                <p className="font-semibold text-sm text-foregroundLigth">
                  Evaluación personalizada
                </p>
                <p className="text-xs text-foreground">
                  Preguntas adaptadas a tu perfil.
                </p>
              </div>
            </div>
          </div>

          {/* Descripción */}

          {/* Botones */}
          <div className="flex flex-col gap-3 w-full max-w-52">
            <button
              onClick={handleStartInterview}
              disabled={isStartingInterview}
              className="btn-primary"
            >
              {isStartingInterview ? (
                <>
                  <Loading />
                  <span>Iniciando...</span>
                </>
              ) : (
                <>
                  <span>Comenzar</span>
                </>
              )}
            </button>

            <button
              onClick={handleSkipInterview}
              disabled={isStartingInterview}
              className="btn-secondary"
            >
              {isStartingInterview ? "Enviando..." : "No deseo presentarla"}
            </button>
          </div>

          {/* Nota al pie */}
          <p className="text-xs text-foregroundLigth/60 max-w-md">
            💡 Tip: Responde con honestidad y detalla tu experiencia relevante
          </p>
        </motion.div>
      );
    }

    // READY - Entrevista en curso
    if (readyToApply === "READY") {
      if (bootLoading || !currentQuestion) {
        return (
          <div className="w-full h-full flex flex-col gap-4 text-center justify-center items-center min-h-96">
            <LoadingAi />
            <p className="text-foregroundLigth font-medium">
              Preparando tu entrevista...
            </p>
            <p className="text-sm text-foregroundLigth/60">
              Generando preguntas personalizadas <br /> basadas en tu perfil
            </p>
          </div>
        );
      }
      return (
        <QuestionRenderer
          job={job}
          user={user}
          profile={profile}
          currentQuestion={currentQuestion}
          conversation={conversation}
          setConversation={setConversation}
          setCurrentQuestion={setCurrentQuestion}
        />
      );
    }

    // Fallback
    return (
      <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center min-h-96">
        <Loading />
      </div>
    );
  };

  return (
    <CardComun>
      <i
        onClick={closeModal}
        className="cursor-pointer size-12 md:size-6 flex justify-center items-center max-lg:border max-lg:border-foregroundLigth/10 max-lg:rounded-full absolute md:right-2 md:top-2 max-md:left-1/2 max-md:-translate-x-1/2 max-md:bottom-4 z-10"
      >
        <X />
      </i>
      {renderContent()}
    </CardComun>
  );
};
