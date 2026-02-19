// app/api/cv-extract/route.js
import { NextResponse } from "next/server";

export const runtime = "nodejs"; // Asegura el entorno Node.js para Buffer/Blob

// Obtener variables de entorno (Asegúrate de que estén configuradas en Vercel)
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
const N8N_API_KEY = process.env.N8N_API_KEY;

export async function POST(req) {
  try {
    // 1. Recibir y analizar el FormData nativo
    const formData = await req.formData();

    // Obtener los campos
    const pdfFile = formData.get("data"); // El archivo binario (File object)
    const userId = formData.get("userId"); // El ID de usuario (string)

    if (!pdfFile || !userId) {
      return NextResponse.json(
        { ok: false, error: "Faltan archivo (data) o userId." },
        { status: 400 }
      );
    }

    // 4. Crear el FormData para el reenvío a n8n
    const n8nFormData = new FormData();
    n8nFormData.append("data", pdfFile); // Reenviar el archivo binario
    n8nFormData.append("userId", userId); // Reenviar el userId

    // 5. Llamada DIRECTA a n8n con el encabezado
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        // Incluimos el encabezado de autenticación requerido por n8n
        "x-goog-api-key": N8N_API_KEY,
        // FormData nativo se encarga de Content-Type: multipart/form-data; boundary=...
      },
      body: n8nFormData,
    });

    // 6. Verificación de Respuesta Inmediata
    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `❌ Error en la recepcion: ${response.status} - ${errorText}`
      );
      throw new Error(`n8n error ${response.status}: ${errorText}`);
    }

    return NextResponse.json({
      ok: true,
      userId: userId,
    });
  } catch (error) {
    console.error(
      "❌ Error (Fallo de conexión o reenvío):",
      error
    );
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
}
