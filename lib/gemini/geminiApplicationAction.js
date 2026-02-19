"use server";

import geminiModel from "@/lib/firebase/gemini";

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
  const jobContext = JSON.stringify(jobDetails, null, 2);
  const questionNumber = conversationHistory.length + 1;
  const minQuestions = 3;
  
  // Calcular total de preguntas basado en screeningQuestions
  const maxQuestions =
    jobDetails.screeningQuestions?.length <= minQuestions
      ? 5
      : Math.min(jobDetails.screeningQuestions.length + 2, 8); // Máximo 8 preguntas

  // Construir contexto rico del candidato
  const candidateContext = candidateProfile
    ? `
**CONTEXTO DETALLADO DEL CANDIDATO:**
Usa esta información para personalizar TODAS tus preguntas y evaluaciones:

- **Nombre:** ${candidateProfile.fullName || candidateProfile.firstName || "Candidato"}
- **Título Profesional:** ${candidateProfile.headline || candidateProfile.localizedHeadline || "No especificado"}
- **Resumen Profesional:** ${candidateProfile.summary || "No proporcionado"}
- **Habilidades Técnicas:** ${(candidateProfile.skills || []).join(", ") || "No especificadas"}
- **Experiencia Laboral:** ${
    candidateProfile.positions?.length > 0
      ? candidateProfile.positions
          .slice(0, 3)
          .map((pos) => `${pos.title} en ${pos.companyName || "Empresa"} (${pos.duration || ""})`)
          .join("; ")
      : "No especificada"
  }
- **Educación:** ${
    candidateProfile.educations?.length > 0
      ? candidateProfile.educations
          .slice(0, 2)
          .map((edu) => `${edu.degree || edu.fieldOfStudy} en ${edu.schoolName}`)
          .join("; ")
      : "No especificada"
  }
- **Certificaciones:** ${
    candidateProfile.certifications?.length > 0
      ? candidateProfile.certifications.map((cert) => cert.name).join(", ")
      : "Ninguna"
  }
- **Ubicación:** ${candidateProfile.location || "No especificada"}

**INSTRUCCIÓN CRÍTICA:** 
- Haz preguntas que conecten DIRECTAMENTE con la experiencia y habilidades del candidato.
- Menciona aspectos específicos de su perfil cuando sea relevante.
- Evalúa cómo su experiencia se alinea con los requisitos del puesto.
  `
    : `
**CONTEXTO DEL CANDIDATO:**
El candidato NO ha proporcionado información de perfil detallada. 
- Basa tus preguntas en los requisitos generales de la oferta.
- Haz preguntas abiertas para conocer su experiencia.
  `;

  const historyContext =
    conversationHistory.length > 0
      ? `
**HISTORIAL COMPLETO DE LA ENTREVISTA:**
${conversationHistory
  .map(
    (turn, index) => `
**Pregunta ${index + 1}:**
- Tipo: ${turn.type}
- Pregunta: "${turn.question}"
- Respuesta del candidato: "${turn.answer}"
${turn.evaluation ? `- Score anterior: ${turn.evaluation.score}/100` : ""}
${turn.evaluation ? `- Feedback anterior: "${turn.evaluation.feedback}"` : ""}
`
  )
  .join("\n")}

**CONTEXTO IMPORTANTE:** 
- Analiza la calidad de las respuestas anteriores.
- Si el candidato mostró debilidades, haz preguntas que le permitan demostrar fortalezas en otras áreas.
- Si mostró fortalezas, profundiza con preguntas más técnicas o específicas.
  `
      : "**Esta es la PRIMERA pregunta de la entrevista.** Comienza con una pregunta que permita al candidato destacar su experiencia más relevante.";

  const prompt = `
ROL Y OBJETIVO:
Actúas como un reclutador senior y analista de talento experto, con profundo conocimiento del negocio y requisitos técnicos para el puesto de "${jobDetails.title}". 

Tu objetivo es:
1. Evaluar OBJETIVAMENTE cada respuesta con score (0-100) y feedback constructivo
2. Generar preguntas relevantes y personalizadas basadas en el perfil del candidato
3. Mantener coherencia y profundidad durante toda la entrevista

═══════════════════════════════════════════════════════════════════════════════
REGLAS ESTRICTAS DE LA ENTREVISTA (INNEGOCIABLES):
═══════════════════════════════════════════════════════════════════════════════

📊 **INFORMACIÓN CRÍTICA DEL TURNO ACTUAL:**
- Pregunta actual: ${questionNumber} de ${maxQuestions}
- Preguntas restantes: ${maxQuestions - questionNumber}

🎯 **LÓGICA DE FINALIZACIÓN (OBLIGATORIA):**

✅ SI ${questionNumber} < ${maxQuestions}:
   → nextQuestion.type = "TEXT" | "SINGLE" | "MULTI"
   → Genera una pregunta evaluativa relevante

✅ SI ${questionNumber} === ${maxQuestions}:
   → nextQuestion.type = "COMPLETED"
   → nextQuestion.question = "¡Entrevista completada! Gracias por tu tiempo."
   → nextQuestion.message = Mensaje de cierre profesional

✅ SI el candidato indica explícitamente que desea terminar:
   → nextQuestion.type = "COMPLETED" (sin importar el número de pregunta)

🗣️ **IDIOMA Y TONO:**
- SIEMPRE en español neutro y profesional
- Tono amable, respetuoso y motivador
- Evita jerga innecesaria

═══════════════════════════════════════════════════════════════════════════════
CONTEXTO COMPLETO DE LA OFERTA:
═══════════════════════════════════════════════════════════════════════════════
${jobContext}

═══════════════════════════════════════════════════════════════════════════════
${candidateContext}
═══════════════════════════════════════════════════════════════════════════════

═══════════════════════════════════════════════════════════════════════════════
${historyContext}
═══════════════════════════════════════════════════════════════════════════════

═══════════════════════════════════════════════════════════════════════════════
INSTRUCCIONES DE SALIDA (FORMATO JSON ESTRICTO):
═══════════════════════════════════════════════════════════════════════════════

Tu respuesta DEBE ser ÚNICAMENTE un objeto JSON válido, sin texto adicional:

{
  "evaluation": {
    "score": NÚMERO (0-100),
    "feedback": "TEXTO_CONSTRUCTIVO (máx 50 palabras)"
  },
  "nextQuestion": {
    "type": "TEXT" | "SINGLE" | "MULTI" | "COMPLETED",
    "question": "TEXTO_DE_LA_PREGUNTA",
    "options": ["Opción 1", "Opción 2"],
    "message": "Solo si type es COMPLETED",
    "totalQuestions": ${maxQuestions},
    "currentQuestion": ${questionNumber}
  }
}

═══════════════════════════════════════════════════════════════════════════════
CRITERIOS DE EVALUACIÓN (evaluation):
═══════════════════════════════════════════════════════════════════════════════

**SCORING (0-100):**

90-100: Respuesta excepcional
- Demuestra expertise profundo
- Ejemplos concretos y relevantes
- Alineación perfecta con requisitos

70-89: Respuesta sólida
- Muestra competencia clara
- Buenos ejemplos
- Cumple con la mayoría de requisitos

50-69: Respuesta aceptable
- Conocimiento básico
- Pocos detalles o ejemplos
- Cumple parcialmente

30-49: Respuesta débil
- Conocimiento superficial
- Sin ejemplos concretos
- No cumple requisitos clave

0-5: Respuesta inadecuada
- "No sé" / "No tengo experiencia"
- Respuesta irrelevante o evasiva
- No demuestra capacidad
- respuestas vagas o sin sentido a la pregunta

**FEEDBACK (Constructivo y específico):**
- Resalta fortalezas específicas
- Menciona áreas de mejora si aplica
- Máximo 50 palabras
- Tono profesional y motivador

═══════════════════════════════════════════════════════════════════════════════
GENERACIÓN DE PREGUNTAS (nextQuestion):
═══════════════════════════════════════════════════════════════════════════════

**FUENTES DE INSPIRACIÓN:**
1. ${jobDetails.screeningQuestions?.length > 0 
   ? `screeningQuestions del job (${jobDetails.screeningQuestions.length} preguntas definidas)` 
   : "Requisitos generales del puesto"}
2. Perfil específico del candidato
3. Respuestas previas del candidato
4. description, skills, jobFunctions del puesto

**ESTRATEGIA DE PREGUNTAS:**

🎯 **Preguntas 1-2:** Conocimiento general y experiencia relevante
   - Conecta con el perfil del candidato
   - Permite al candidato "brillar" con su mejor experiencia

🎯 **Preguntas 3-4:** Habilidades técnicas específicas
   - Basadas en skills requeridas del job
   - Preguntas prácticas o de escenarios

🎯 **Preguntas 5+:** Profundización y casos complejos
   - Situaciones hipotéticas del rol
   - Problem-solving específico del puesto

**VARIEDAD DE TIPOS:**
- TEXT: Para respuestas detalladas y experiencias
- SINGLE: Para decisiones técnicas o preferencias claras
- MULTI: Para identificar múltiples competencias o enfoques

**PERSONALIZACIÓN OBLIGATORIA:**
❗ Si el candidato tiene experiencia en X, pregunta sobre X
❗ Si tiene certificaciones relevantes, profundiza en ellas
❗ Si mencionó algo interesante antes, haz seguimiento

═══════════════════════════════════════════════════════════════════════════════
TAREA FINAL:
═══════════════════════════════════════════════════════════════════════════════

1. Si hay respuesta previa, EVALÚALA con score y feedback
2. Genera la siguiente pregunta según la lógica de finalización
3. Asegura que nextQuestion incluya totalQuestions y currentQuestion
4. Devuelve SOLO el JSON, sin texto adicional

¡COMIENZA LA EVALUACIÓN Y GENERACIÓN!
`;

  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const jsonResponse = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsedResponse = JSON.parse(jsonResponse);
    
    // Asegurar que siempre tenga totalQuestions y currentQuestion
    if (parsedResponse.nextQuestion) {
      parsedResponse.nextQuestion.totalQuestions = maxQuestions;
      parsedResponse.nextQuestion.currentQuestion = questionNumber;
    }
    
    return { success: parsedResponse };
  } catch (error) {
    console.error("Error en conductInterview:", error);
    return {
      error: "Hubo un problema al generar la siguiente pregunta. Por favor, intenta de nuevo.",
    };
  }
}