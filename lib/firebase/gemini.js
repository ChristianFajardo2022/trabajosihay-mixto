// lib/gemini.js
// IMPORTANT: This file should ONLY be imported in server-side code.

import { GoogleGenerativeAI } from "@google/generative-ai";

// Asegúrate de haber configurado la variable de entorno/secreto GEMINI_API_KEY
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  // Lanza un error si la clave no está configurada para evitar fallos silenciosos
  throw new Error("GEMINI_API_KEY environment variable not set.");
}

let genAIInstance;
let modelInstance;

try {
  genAIInstance = new GoogleGenerativeAI(apiKey);
  // Elige el modelo adecuado - consulta la documentación de Gemini API
  modelInstance = genAIInstance.getGenerativeModel({ model: "gemini-2.0-flash" });
} catch (error) {
   console.error("Error initializing GoogleGenerativeAI or getting model:", error);
   // Puedes decidir si lanzar el error o manejarlo de otra forma
   throw error; // Opcional: relanzar para detener la ejecución si es crítico
}

// Exporta solo la instancia del modelo si es lo único que necesitas
// O exporta 'genAIInstance' si necesitas más funcionalidades
export default modelInstance; // Exporta el modelo directamente
// export { genAIInstance, modelInstance }; // Alternativa