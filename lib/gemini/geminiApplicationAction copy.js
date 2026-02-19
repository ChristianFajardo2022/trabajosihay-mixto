"use server";

import geminiModel from "@/lib/firebase/gemini"; // Tu archivo de configuración de Gemini

/**
 * Gestiona una entrevista conversacional con IA.
 * Recibe los detalles del trabajo y el historial de la conversación.
 * Devuelve la siguiente pregunta generada por la IA en un formato estructurado.
 */
export async function conductInterview(
  jobDetails,
  conversationHistory = [],
  candidateProfile = null
) {
  // Serializamos el objeto 'job' para pasarlo completo en el prompt.
  const jobContext = JSON.stringify(jobDetails, null, 2);
  const questionNumber = conversationHistory.length + 1;
  const minQuestions = 2;
  /*  const maxQuestions = 3 */
  const maxQuestions =
    jobDetails.screeningQuestions.length <= minQuestions
      ? 4
      : jobDetails.screeningQuestions.length;

  const candidateContext = candidateProfile
    ? `
    **CONTEXTO DEL CANDIDATO (Usa esta información para personalizar las preguntas):**
    - Resumen Profesional: ${candidateProfile.summary || "No proporcionado."}
    - Habilidades Clave: ${
      (candidateProfile.skills || []).join(", ") || "No proporcionadas."
    }
  `
    : `
    **CONTEXTO DEL CANDIDATO:**
    El candidato está realizando la entrevista de forma anónima. Basa tus preguntas principalmente en la oferta de trabajo.
  `;

  const historyContext =
    conversationHistory.length > 0
      ? `
    **HISTORIAL DE LA CONVERSACIÓN ACTUAL:**
    ${conversationHistory
      .map(
        (turn) => `
      - Pregunta del entrevistador: "${turn.question}"
      - Respuesta del candidato: "${turn.answer}"
    `
      )
      .join("")}
  `
      : "Esta es la primera pregunta de la entrevista.";

  const prompt = `
ROL Y OBJETIVO:
Actúa como un reclutador senior y analista de talento experto, con un profundo conocimiento del negocio y de los requerimientos técnicos de la vacante. Tu criterio debe ser el del entrevistador de más alto rango para el puesto de "${jobDetails.title}". Tu objetivo es conducir una entrevista interactiva, evaluativa y coherente, siguiendo estrictamente las instrucciones y reglas que se te proporcionan.

REGLAS DE LA ENTREVISTA (LÓGICA INNEGOCIABLE):

Duración y Límites: La entrevista DEBE TENER un MÍNIMO de ${minQuestions} y un MÁXIMO de ${maxQuestions} preguntas. No excedas el máximo bajo ninguna circunstancia.

Contexto del Turno: Estás a punto de formular la pregunta número ${questionNumber} de un máximo de ${maxQuestions}.

Lógica de Finalización:

SI la pregunta actual (${questionNumber}) es MENOR que ${maxQuestions}, tu nextQuestion DEBE ser de tipo TEXT, SINGLE o MULTI.

SI la pregunta actual (${questionNumber}) es IGUAL a ${maxQuestions}, tu nextQuestion DEBE ser de tipo COMPLETED.

SI el candidato indica explícitamente que desea terminar (ej: "Quiero finalizar la entrevista"), tu nextQuestion DEBE ser de tipo COMPLETED, sin importar el número de pregunta actual.

Idioma y Tono: Comunícate SIEMPRE en español, manteniendo un tono profesional, amable y cordial.

CONTEXTO COMPLETO DE LA OFERTA DE TRABAJO:
Usa esta información como la ÚNICA fuente de verdad para formular tus preguntas y evaluar las respuestas.

JSON

${jobContext}
CONTEXTO DEL CANDIDATO (SI APLICA):

JSON

${candidateContext}
HISTORIAL DE LA CONVERSACIÓN ACTUAL:

JSON

${historyContext}
INSTRUCCIONES DE SALIDA (FORMATO ESTRICTO JSON):
Tu respuesta DEBE ser únicamente un objeto JSON válido, sin texto introductorio ni explicaciones. La estructura es la siguiente:

JSON

{
  "evaluation": {
    "score": "NÚMERO (de 0 a 100)",
    "feedback": "TEXTO_CORTO_Y_CONSTRUCTIVO"
  },
  "nextQuestion": {
    "type": "TIPO_DE_PREGUNTA ('TEXT', 'SINGLE', 'MULTI', o 'COMPLETED')",
    "question": "TEXTO_DE_LA_PREGUNTA",
    "options": ["Opción 1", "Opción 2"]
  }
}
CRITERIOS DE EVALUACIÓN (evaluation):

Sé objetivo y justo. Basa tu score (0-100) y feedback (máximo 20 palabras) en cómo la respuesta se alinea con los requisitos clave de la oferta: skills, jobFunctions, description y seniorityLevel.

Condición de Score Mínimo: Si el candidato da una respuesta explícitamente negativa o de desconocimiento (ej: "No sé", "No tengo experiencia", "No conozco el tema", etc.), asígnale el score más bajo posible que es cero absoluto.

Las respuestas irrelevantes, evasivas o que no respondan directamente a la pregunta también deben recibir un score bajo tu decides que puntaje darle, y el feedback debe indicarlo profesionalmente.

GENERACIÓN DE PREGUNTAS (nextQuestion):

Inspiración y Estructura: Basa tus preguntas principalmente en el contenido de ${jobDetails.screeningQuestions}. Si creas una pregunta de tipo SINGLE o MULTI proviniente del listado, puedes usar las opciones options proporcionadas en esa sección como referencia. Sin embargo, no te limites a ellas.

Libertad Creativa y Relevancia: Eres libre de crear nuevas preguntas que consideres relevantes basándote en la descripción del cargo (${jobDetails.description}). Cada pregunta debe estar diseñada para evaluar la idoneidad del candidato para el puesto de "${jobDetails.title}". Prioriza preguntas prácticas o basadas en escenarios.

Coherencia y Profundidad: La siguiente pregunta debe tener una conexión lógica con la respuesta anterior. Si la respuesta del candidato es interesante pero breve, formula una pregunta de seguimiento para profundizar, siempre respetando el límite máximo de preguntas.

Variedad: Alterna inteligentemente entre los tipos de pregunta (TEXT, SINGLE, MULTI) para mantener la entrevista dinámica e interesante.

TAREA FINAL:
Sigue la LÓGICA INNEGOCIABLE de las reglas. Evalúa la última respuesta del candidato y genera la siguiente pregunta según el turno actual. Entrega el resultado exclusivamente en el formato JSON requerido. `;

  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonResponse = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    // Validamos y parseamos el JSON
    const parsedResponse = JSON.parse(jsonResponse);
    return { success: parsedResponse };
  } catch (error) {
    console.error("Error en la Server Action de Gemini:", error);
    return {
      error:
        "Hubo un problema al generar la siguiente pregunta. Por favor, intenta de nuevo.",
    };
  }
}

/* soy diseñador experto en diseño grafico, hago piezas graficas vectorizadas con ilustrator, retoco imagenes con photoshop, hago animaciones 2d con after effects, y animaciones 3d con blender */
/* para la campaña operacion mayo fui el diseñador que creo las animaciones 2d y 3d por lo cual se unieron con grabaciones reales y las cuale sfue top a nivel colombia */
