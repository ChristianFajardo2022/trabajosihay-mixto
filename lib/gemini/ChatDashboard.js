"use server";
import geminiModel from "@/lib/firebase/gemini";
import { listApplicants } from "@/lib/firestore/jobs";

/**
 * Consulta los postulantes y sus respuestas para un job.
 * AJUSTADO: usa aiScore y interview (no answers ni score).
 */
export async function getApplicantsData(jobId) {
  const applicants = await listApplicants(jobId);
  // Simplifica los datos para el prompt
  return applicants.map((app) => ({
    id: app.id,
    candidateName: app.candidateName,
    candidateHeadline: app.candidateHeadline,
    aiScore: app.aiScore ?? null, // <-- usa aiScore
    interview: app.interview ?? [], // <-- usa interview
  }));
}

/**
 * Gestiona una entrevista conversacional con IA.
 * Devuelve la siguiente pregunta como JSON válido.
 */
export async function conductInterview(jobDetails, conversationHistory = []) {
  const jobContext = JSON.stringify(jobDetails, null, 2);

  const historyContext =
    conversationHistory.length > 0
      ? `
      **Historial de la Conversación Actual:**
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
    **ROL Y OBJETIVO:**
    Actúa como el entrevistador de mayor rango para la empresa "${jobDetails.companyName}" en la vacante "${jobDetails.title}".
    Genera UNA sola pregunta por turno (3 a 5 en total). Basar cada pregunta en el contexto y respuestas previas.

    **CONTEXTO DE LA OFERTA DE TRABAJO:**
    ${jobContext}
    ${historyContext}

    **INSTRUCCIONES DE SALIDA (OBLIGATORIO):**
    Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional ni \`\`\`.
    Estructura:
    {
      "type": "TEXT" | "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "COMPLETED",
      "question": "Texto",
      "options": ["..."] // solo para SINGLE_CHOICE o MULTIPLE_CHOICE
    }
  `;

  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Limpieza y parseo estricto de JSON
    const jsonResponse = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsedResponse = JSON.parse(jsonResponse);
    return { success: parsedResponse };
  } catch (error) {
    console.error(
      "Error en la Server Action de Gemini (conductInterview):",
      error
    );
    return {
      error:
        "Hubo un problema al generar la siguiente pregunta. Por favor, intenta de nuevo.",
    };
  }
}

/**
 * Chat IA para empleador: consulta sobre postulantes, preguntas y score.
 * Devuelve SIEMPRE JSON (parseado) para que el front lo pueda renderizar.
 */
export async function chatWithDashboardIA({
  jobDetails,
  jobId,
  message,
  history = [],
}) {
  const applicants = await getApplicantsData(jobId);
  const jobContext = JSON.stringify(jobDetails, null, 2);
  const applicantsContext = JSON.stringify(applicants, null, 2);
  const historyContext =
    history.length > 0
      ? `
      **Historial del Chat:**
      ${history
        .map((turn) => `- Usuario: "${turn.user}"\n- IA: "${turn.ia}"`)
        .join("\n")}
    `
      : "Este es el primer mensaje del chat.";

  const prompt = `
    Eres un asistente para el empleador en la plataforma TrabajoSíHay.
    La vacante es: "${jobDetails.title}".

    **Datos disponibles**
    - Detalles de la oferta: ${jobContext}
    - Postulantes (con aiScore e interview): ${applicantsContext}

    **El usuario puede pedir**
    - Ver preguntas/respuestas de postulantes
    - Scores (aiScore) por candidato
    - Comparaciones
    - Resúmenes en tabla

    **Mensaje del usuario**
    "${message}"

    **Cómo responder (OBLIGATORIO)**
    Devuelve ÚNICAMENTE un JSON válido (sin texto adicional ni \`\`\`), que el frontend parseará con JSON.parse.
    Usa una de estas estructuras (elige la que mejor aplique y puedes combinar en "blocks"):

    {
      "blocks": [
        { "type": "heading", "level": 1, "text": "Título" },
        { "type": "paragraph", "text": "Texto con saltos de línea usando \\n cuando sea necesario." },
        {
          "type": "table",
          "title": "Opcional",
          "columns": ["Col1","Col2","Col3"],
          "rows": [["v1","v2","v3"], ["..."]]
        },
        {
          "type": "qa_list",
          "title": "Opcional",
          "items": [
            {
              "who": "Nombre o email",
              "question": "Texto",
              "answer": "Texto",
              "score": 0,
              "feedback": "Comentario"
            }
          ]
        }
      ]
    }

    Reglas:
    - No incluyas NINGÚN texto fuera del JSON.
    - No uses Markdown.
    - Si el usuario pide “scores”, responde con un bloque "table" con columnas ["Candidato","Score Promedio"] o lo que aplique.
    - Si pide “preguntas y respuestas”, usa "qa_list" y/o una "table" clara: ["Candidato","Pregunta","Respuesta","Score","Feedback"].
  `;

  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Limpieza y parseo estricto de JSON
    const jsonResponse = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(jsonResponse);
    return { success: parsed };
  } catch (error) {
    console.error("Error en chatWithDashboardIA:", error);
    return {
      error:
        "Hubo un problema al consultar la IA o el formato JSON no fue válido.",
    };
  }
}

import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase/clientApp";

// Función para listar postulantes con filtros
export async function listFilteredApplicants({
  jobId,
  queryText = "",
  city = null,
  minExp = null,
  status = null,
  sortBy = "none",
  limitN = 20,
}) {
  const applicantsRef = collection(db, `jobs/${jobId}/applications`);
  let q = query(applicantsRef);

  // Filtrar por nombre o headline
  if (queryText) {
    q = query(
      applicantsRef,
      where("candidateName", "array-contains", queryText), // Para búsqueda en Firestore
      limit(limitN)
    );
  }

  // Filtrar por ciudad
  if (city) {
    q = query(q, where("candidateSnapshot.location.city", "==", city));
  }

  // Filtrar por años de experiencia mínima
  if (minExp !== null) {
    q = query(q, where("candidateSnapshot.experienceYears", ">=", minExp));
  }

  // Filtrar por estado
  if (status) {
    q = query(q, where("status", "==", status));
  }

  // Ordenar por AI Score o experiencia
  if (sortBy === "aiScore") {
    q = query(q, orderBy("aiScore", "desc"));
  } else if (sortBy === "experience") {
    q = query(q, orderBy("candidateSnapshot.experienceYears", "desc"));
  } else if (sortBy === "recent") {
    q = query(q, orderBy("createdAt", "desc"));
  }

  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}
