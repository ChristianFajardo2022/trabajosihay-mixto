// app/api/cv-save/route.js

import { NextResponse } from "next/server";
// Importamos la instancia de Firestore del SDK de Admin que ya tienes
import { adminDb } from "@/lib/firebase/adminApp";
import { FieldValue } from "firebase-admin/firestore";

export async function POST(request) {
  // 1. Declarar e inicializar 'body' de forma segura
  let body = {};

  try {
    // 2. Leer el cuerpo de la solicitud JSON
    body = await request.json();
  } catch (e) {
    // Manejo de error si el cuerpo no es un JSON válido
    console.error("Error 400: JSON inválido o vacío.", e.message);
    return NextResponse.json(
      {
        ok: false,
        error:
          "Cuerpo de la solicitud JSON inválido o vacío. Verifica n8n/Postman.",
      },
      { status: 400 }
    );
  }

  const { userId, data } = body;

  // 3. Validación de campos esenciales
  if (!userId || typeof userId !== "string" || userId.trim() === "") {
    return NextResponse.json(
      {
        ok: false,
        error: "Falta el campo 'userId' o no es una cadena válida.",
      },
      { status: 400 }
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json(
      { ok: false, error: "Falta el campo 'data' o no es un objeto JSON." },
      { status: 400 }
    );
  }

  try {
    // 4. Lógica de Guardado en Firestore
    // Definir la referencia: colección 'candidatos_publico', documento con el ID de 'userId'
    const docRef = adminDb.collection("candidatos_publico").doc(userId);

    // Usar .set() para guardar los datos y la metadata
    await docRef.set(
      {
        ...data, // Despliega todos los campos de 'data' (summary, skills, etc.)
        // Campos de metadata para control de cambios
        updatedAt: FieldValue.serverTimestamp(),
        source: "n8n_webhook",
      },
      { merge: true } // merge: true es crucial para no borrar datos si el documento ya existe
    );

    // 5. Respuesta de éxito
    console.log(`Guardado Exitoso: Documento ${userId} actualizado.`);
    return NextResponse.json(
      {
        ok: true,
        message: `Documento ${userId} creado/actualizado en 'candidatos_publico'.`,
      },
      { status: 200 }
    );
  } catch (error) {
    // 6. Manejo de errores de Firestore/Servidor
    console.error("Error CRÍTICO al guardar en Firebase:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Error interno del servidor al interactuar con Firestore.",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
