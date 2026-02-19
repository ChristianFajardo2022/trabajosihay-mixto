// components/single-job/ApplicationAi.jsx
"use client";

import { useState, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { CircleCheckBig, X } from "lucide-react";
import { conductInterview } from "@/lib/gemini/geminiApplicationAction";
import { checkIfAlreadyApplied } from "@/lib/firestore/jobs";
import { useAuthStore } from "@/store/useAuthStore";
import { toPlain } from "@/lib/utils/helpers/toPlain";
import { LoadingAi } from "@/components/animations/LoadingAi";
import { QuestionRenderer } from "./PreguntasRender";
import { ApplicationCV } from "./ApplicationCV";
import { TermsAndConsent } from "../terms/TermsAndConsent";
// import { FeedbackGemini } from "./FeedbackGemini";

/** --- Subcomponente: Términos y Condiciones --- */

export const ApplicationAi = ({ job, closeModal }) => {
  const [conversation, setConversation] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const [interviewStatus, setInterviewStatus] = useState("TERMS");
  const { user, profile, loading } = useAuthStore();

  // Efecto para iniciar el flujo de la entrevista
  useEffect(() => {
    let ignore = false;

    const boot = async () => {
      const termsKey = `aiInterview:terms:${job?.id}:${user?.uid ?? "anon"}`;
      const accepted =
        typeof window !== "undefined" && localStorage.getItem(termsKey) === "1";

      if (!accepted) {
        // Primero debe aceptar términos
        setInterviewStatus("TERMS");
        return;
      }

      // Con términos aceptados, seguimos el flujo normal
      if (interviewStatus === "CHECKING") {
        setInterviewStatus("CHECKING");
      }

      // Verifica si ya aplicó
      if (user) {
        const hasApplied = await checkIfAlreadyApplied({
          jobId: job.id,
          userId: user.uid,
        });
        if (ignore) return;
        if (hasApplied) {
          setInterviewStatus("ALREADY_APPLIED");
          return;
        }
      }

      // Revisa si ya completó entrevista (no repetirla)
      try {
        const interviewKey = `aiInterview:${job?.id}:${user?.uid ?? "anon"}`;
        if (typeof window !== "undefined") {
          const raw = localStorage.getItem(interviewKey);
          if (raw) {
            const saved = JSON.parse(raw);
            if (saved?.done) {
              if (Array.isArray(saved.history)) setConversation(saved.history);
              setInterviewStatus("COMPLETED");
              return;
            }
          }
        }
      } catch (e) {
        console.warn("localStorage interview flag error:", e);
      }

      // Si no se ha completado, inicia la entrevista
      setInterviewStatus("INTERVIEWING");
      setIsLoading(true);
      const cleanJob = toPlain(job);
      const cleanProfile = toPlain(profile);
      const result = await conductInterview(cleanJob, [], cleanProfile);

      if (!ignore) {
        setCurrentQuestion(result.success?.nextQuestion || result.success);
        setIsLoading(false);
      }
    };

    boot();
    return () => {
      ignore = true;
    };
  }, [job, user?.uid, profile, interviewStatus]);

  // Maneja la respuesta y avanza a la siguiente pregunta
  const handleNextQuestion = async () => {
    if (currentAnswer === null || currentAnswer.length === 0) {
      alert("Por favor, proporciona una respuesta.");
      return;
    }

    const updatedHistory = [
      ...conversation,
      {
        question: currentQuestion.question,
        answer: currentAnswer,
        score: null,
        feedback: null,
      },
    ];
    setConversation(updatedHistory);
    setCurrentAnswer(null);
    setIsLoading(true);
    setCurrentQuestion(null);

    const cleanJob = toPlain(job);
    const cleanProfile = toPlain(profile);
    const result = await conductInterview(
      cleanJob,
      updatedHistory,
      cleanProfile
    );

    setIsLoading(false);

    if (result.success) {
      const { evaluation, nextQuestion } = result.success;
      if (evaluation) {
        setConversation((prev) => {
          const newConv = [...prev];
          newConv[newConv.length - 1].score = evaluation.score;
          newConv[newConv.length - 1].feedback = evaluation.feedback;
          return newConv;
        });
      }
      if (nextQuestion.type === "COMPLETED") {
        setInterviewStatus("COMPLETED");
      }
      setCurrentQuestion(nextQuestion);
    } else {
      setError(result.error);
    }
  };
 
  

  // Guardar/recuperar flag para no repetir la entrevista (solo cuando se complete)
  useEffect(() => {
    try {
      const storageKey = `aiInterview:${job?.id}:${user?.uid ?? "anon"}`;

      if (typeof window !== "undefined") {
        if (interviewStatus === "COMPLETED") {
          const payload = {
            done: true,
            at: Date.now(),
            history: conversation, // puedes quitarlo si no quieres restaurar
          };
          localStorage.setItem(storageKey, JSON.stringify(payload));
        }
      }
    } catch (e) {
      console.warn("localStorage interview flag error:", e);
    }
  }, [interviewStatus, conversation, job?.id, user?.uid]);

  const renderContent = () => {
    switch (interviewStatus) {
      case "TERMS":
        return (
          <TermsAndConsent
            job={job}
            loading={loading}
            setInterviewStatus={setInterviewStatus}
          />
        );

      case "CHECKING":
        return (
          <div className="flex justify-center items-center h-40">
            <LoadingAi text={"Verificando..."} />
          </div>
        );

      case "ALREADY_APPLIED":
        return (
          <>
            <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center min-h-96">
              <CircleCheckBig className={"text-confirm"} size={52} />
              <p className="font-semibold text-lg text-foregroundLigth">
                ¡Postulación enviada con éxito!
              </p>
              <p className="text-md text-md">
                Ya has aplicado a esta vacante. <br /> ¡Te deseamos mucho éxito
                en el proceso!
              </p>
            </div>
          </>
        );

      case "COMPLETED":
        return <ApplicationCV job={job} interviewHistory={conversation} />;

      case "INTERVIEWING":
      default:
        return (
          <>
            {/* <FeedbackGemini conversation={ conversation } /> */}
            <AnimatePresence mode="wait">
              {isLoading && !currentQuestion && (
                <div className="flex justify-center items-center h-40">
                  <LoadingAi text={"Analizando..."} />
                </div>
              )}
              {error && <p className="text-cancelado">{error}</p>}

              {currentQuestion && currentQuestion.type !== "COMPLETED" && (
                <QuestionRenderer
                  question={currentQuestion}
                  currentAnswer={currentAnswer}
                  onAnswerChange={setCurrentAnswer}
                  onSubmit={handleNextQuestion}
                  isLoading={isLoading}
                />
              )}
            </AnimatePresence>
          </>
        );
    }
  };

  return (
    <div className="  mx-auto  max-h-[90vh] md:max-h-[80vh] min-h-140 h-full overflow-y-auto w-fit min-w-119 relative flex justify-center items-center">
      <i
        onClick={closeModal}
        className="cursor-pointer size-6 absolute right-2 top-2 z-10"
      >
        <X />
      </i>
      {renderContent()}
    </div>
  );
};
