import { useState } from "react";
import { motion } from "framer-motion";
import { LoadingIndicator } from "@/components/ui/LoadingIndicator";
import { conductInterview } from "@/lib/gemini/geminiApplicationAction";
import { createFinalApplication } from "@/lib/actions/job/applicationActions";
import { toPlain } from "@/lib/utils/helpers/toPlain";
import {
  ArrowBigLeft,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  ChevronRight,
} from "lucide-react";
import { Loading } from "../loaders/Loading";
import { applyToJob } from "@/lib/firestore/jobs";

// --- FUNCIÓN HELPER PARA CALCULAR EL PROMEDIO DEL SCORE ---
const calculateOverallScore = (conversation) => {
  if (!conversation || conversation.length === 0) {
    return 0;
  }

  // 1. Filtrar y mapear solo los scores válidos (números)
  const scores = conversation
    .map((item) => item.evaluation?.score)
    .filter((score) => typeof score === "number" && !isNaN(score));

  if (scores.length === 0) {
    return 0;
  }

  // 2. Sumar todos los scores
  const totalSum = scores.reduce((sum, score) => sum + score, 0);

  // 3. Calcular y devolver el promedio, redondeado a 1 decimal
  return parseFloat((totalSum / scores.length).toFixed(1));
};
// -----------------------------------------------------------

export const QuestionRenderer = ({
  job,
  user,
  profile,
  currentQuestion,
  conversation,
  setConversation,
  setCurrentQuestion,
}) => {
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState(null);

  // Obtener números de pregunta actuales
  const totalQuestions = currentQuestion?.totalQuestions || 5;
  const currentQuestionNumber =
    currentQuestion?.currentQuestion || conversation.length + 1;
  const progressPercentage = Math.round(
    (currentQuestionNumber / totalQuestions) * 100
  );

  // Validación: si no hay pregunta, no renderizar nada
  if (!currentQuestion) {
    return (
      <div className="w-full h-full flex flex-col gap-2 text-center justify-center items-center">
        <p className="text-foregroundLigth">No hay preguntas disponibles</p>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (
      !currentAnswer ||
      (Array.isArray(currentAnswer) && currentAnswer.length === 0)
    ) {
      return;
    }

    if (!job || !profile) {
      console.error("Faltan datos necesarios:", { job, profile });
      setCurrentQuestion({
        type: "ERROR",
        message: "Faltan datos necesarios para continuar la entrevista.",
      });
      return;
    }

    setIsLoading(true);

    try {
      const newConversation = [
        ...conversation,
        {
          question: currentQuestion.question,
          answer: currentAnswer,
          type: currentQuestion.type,
        },
      ];

      const result = await conductInterview(
        toPlain(job),
        newConversation,
        toPlain(profile)
      );

      if (result.success) {
        // Guardar la evaluación si existe
        if (result.success.evaluation) {
          setLastEvaluation(result.success.evaluation);
        }

        // Actualizar conversación con evaluación
        const conversationWithEvaluation = [
          ...conversation,
          {
            question: currentQuestion.question,
            answer: currentAnswer,
            type: currentQuestion.type,
            evaluation: result.success.evaluation || null,
          },
        ];

        setConversation(conversationWithEvaluation);
        setCurrentAnswer(null);

        // Verificar si hay siguiente pregunta
        if (
          result.success.nextQuestion &&
          result.success.nextQuestion.type !== "COMPLETED"
        ) {
          setCurrentQuestion(result.success.nextQuestion);
        } else {
          // La entrevista ha terminado, crear la aplicación final
          try {
            // *** CÁLCULO DEL SCORE PROMEDIO ANTES DE ENVIAR ***
            const overallScore = calculateOverallScore(
              conversationWithEvaluation
            );

            const applicationResult = await applyToJob({
              jobId: job.id,
              candidate: {
                uid: user.uid,
                displayName: user.displayName ?? null,
              },
              interviewHistory: conversationWithEvaluation,
              overallScore: overallScore, // <-- SE ENVÍA EL PROMEDIO CALCULADO
            });

            if (applicationResult.success) {
              setCurrentQuestion({
                type: "COMPLETED",
                message:
                  applicationResult.message ||
                  "¡Aplicación enviada exitosamente!",
              });
            } else {
              setCurrentQuestion({
                type: "ERROR",
                message:
                  applicationResult.error || "Error al enviar la aplicación",
              });
            }
          } catch (appError) {
            console.error("Error al crear aplicación:", appError);
            setCurrentQuestion({
              type: "ERROR",
              message:
                "Error al procesar tu aplicación. Por favor contacta a soporte.",
            });
          }
        }
      } else {
        console.error("Error en conductInterview:", result.error);
        setCurrentQuestion({
          type: "ERROR",
          message:
            "Hubo un error al procesar tu respuesta. Por favor intenta de nuevo.",
        });
      }
    } catch (error) {
      console.error("Error al enviar respuesta:", error);
      setCurrentQuestion({
        type: "ERROR",
        message:
          "Hubo un error al procesar tu respuesta. Por favor intenta de nuevo.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Manejar estados especiales (completado o error)
  if (currentQuestion.type === "COMPLETED") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full h-full flex flex-col gap-4 text-center justify-center items-center min-h-96"
      >
        <BookmarkCheck className={"text-yellowTH"} size={52} />
        <p className="font-semibold text-xl text-foregroundLigth">
          {currentQuestion.message || "¡Entrevista completada!"}
        </p>
        <p className="text-md">Tu aplicación ha sido enviada exitosamente.</p>
      </motion.div>
    );
  }

  if (currentQuestion.type === "ERROR") {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="w-full h-full flex flex-col gap-4 text-center justify-center items-center min-h-96"
      >
        <div className="text-6xl">⚠️</div>
        <p className="font-semibold text-xl text-red-500">
          {currentQuestion.message}
        </p>
      </motion.div>
    );
  }

  // Renderizar el input según el tipo de pregunta
  const renderInput = () => {
    switch (currentQuestion.type) {
      case "TEXT":
        return (
          <textarea
            value={currentAnswer || ""}
            onChange={(e) => setCurrentAnswer(e.target.value)}
            className="w-full p-3 border border-foregroundLigth/20 rounded-md focus:ring-2 focus:ring-yellowTH focus:border-transparent resize-none"
            rows="5"
            placeholder="Escribe tu respuesta aquí..."
            disabled={isLoading}
          />
        );

      case "SINGLE":
        return (
          <div className="space-y-2">
            {(currentQuestion.options || []).map((opt, index) => (
              <label
                key={`${opt}-${index}`}
                className="flex items-center gap-3 p-3 border rounded-md border-foregroundLigth/20 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <input
                  type="radio"
                  name="single-choice"
                  value={opt}
                  checked={currentAnswer === opt}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  disabled={isLoading}
                  className="form-radio text-yellowTH focus:ring-yellowTH"
                />
                <span className="flex-1">{opt}</span>
              </label>
            ))}
          </div>
        );

      case "MULTI":
        const safeCurrentAnswer = Array.isArray(currentAnswer)
          ? currentAnswer
          : [];
        const options = Array.isArray(currentQuestion.options)
          ? currentQuestion.options
          : [];

        return (
          <div className="space-y-2">
            {options.map((opt, index) => (
              <label
                key={`${opt}-${index}`}
                className="flex items-center gap-3 p-3 border rounded-md border-foregroundLigth/20 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <input
                  type="checkbox"
                  value={opt}
                  checked={safeCurrentAnswer.includes(opt)}
                  onChange={(e) => {
                    const set = new Set(safeCurrentAnswer);
                    e.target.checked ? set.add(opt) : set.delete(opt);
                    setCurrentAnswer(Array.from(set));
                  }}
                  disabled={isLoading}
                  className="form-checkbox text-yellowTH focus:ring-yellowTH"
                />
                <span className="flex-1">{opt}</span>
              </label>
            ))}
          </div>
        );

      default:
        return (
          <p className="text-red-500">
            Tipo de pregunta no reconocido: {currentQuestion.type}
          </p>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 rounded-lg w-full max-w-xl mx-auto flex flex-col justify-center h-full"
    >
      {/* Overlay de carga mientras procesa */}
      {isLoading && (
        <div className="absolute size-full py-32 inset-0 bg-backgroundLigth/99 flex flex-col items-center justify-center z-10 px-6 gap-6">
          <div className="w-full flex justify-between">
            <div className="h-4 w-16 skeleton" />
            <div className="h-4 w-16 skeleton" />
          </div>

          <div className="h-12 w-full skeleton" />
          <div className="h-1 w-full skeleton" />
          <div className="h-full w-full skeleton" />

          <div className="h-160 w-full skeleton" />
          <div className="h-42 w-1/3 self-end skeleton" />
        </div>
      )}

      {/* BARRA DE PROGRESO - SIEMPRE VISIBLE */}
      <div className="mb-6 pb-4 border-b border-foregroundLigth/10">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-semibold text-foregroundLigth">
            Pregunta {currentQuestionNumber} de {totalQuestions}
          </span>
          <span className="text-sm font-medium text-yellowTH">
            {progressPercentage}% completado
          </span>
        </div>
        <div className="w-full bg-foreground/20  rounded-full h-3 overflow-hidden shadow-inner">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="bg-yellowTH h-3 rounded-full shadow-sm"
          />
        </div>
      </div>

      {/* Pregunta */}
      <div className="mb-6">
        <p className="font-semibold text-lg leading-relaxed text-foreground">
          {currentQuestion.question || "Cargando pregunta..."}
        </p>
      </div>

      {/* Input dinámico */}
      <div className="mb-6">{renderInput()}</div>

      {/* Botón de envío */}
      <div className="flex justify-end">
        <button
          onClick={handleSubmit}
          disabled={
            isLoading ||
            !currentAnswer ||
            (Array.isArray(currentAnswer) && currentAnswer.length === 0)
          }
          className="btn-secondary disabled:opacity-15 disabled:!cursor-not-allowed"
        >
          {isLoading ? (
            "Procesando..."
          ) : currentQuestionNumber === totalQuestions ? (
            "Finalizar Entrevista"
          ) : (
            <>
              Siguiente <ArrowRight className="ml-2" />{" "}
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
};
