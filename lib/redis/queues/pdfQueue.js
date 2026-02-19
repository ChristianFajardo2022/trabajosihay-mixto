import { adminDb } from "@/lib/firebase/adminApp";

// 🔥 SIMULACIÓN DE QUEUE CON FIRESTORE + CRON
export const pdfQueue = {
  // "Agregar" job = guardar en Firestore como pendiente
  async add(queueName, jobData, options = {}) {
    const jobId = options.jobId || `pdf-${jobData.userId}-${Date.now()}`;

    console.log(`📨 PDF encolado en Firestore: ${jobData.userId}`);

    // Guardar en Firestore como trabajo pendiente
    await adminDb
      .collection("pdfQueue")
      .doc(jobId)
      .set({
        ...jobData,
        status: "pending",
        queue: queueName,
        createdAt: new Date(),
        scheduledAt: new Date(), // Procesar en el próximo cron
      });

    return { id: jobId };
  },
};

// 🔥 WORKER SIMULADO - Para usar en Cron Job
export const processPendingPDFs = async () => {
  console.log("🔨 Iniciando procesamiento de PDFs pendientes...");

  // Obtener todos los PDFs pendientes
  const pendingJobs = await adminDb
    .collection("pdfQueue")
    .where("status", "==", "pending")
    .orderBy("createdAt", "asc")
    .limit(10) // Procesar máximo 10 por ejecución
    .get();

  console.log(`📦 Encontrados ${pendingJobs.size} PDFs pendientes`);

  for (const doc of pendingJobs.docs) {
    const job = doc.data();

    try {
      console.log(`🔄 Procesando: ${job.userId} - ${job.originalName}`);

      // Actualizar estado a "processing"
      await doc.ref.update({ status: "processing", startedAt: new Date() });

      // 🔥 TU LÓGICA ACTUAL DE PROCESAMIENTO (la misma)
      const n8nResult = await enviarAN8N(job.pdfArray, job.originalName);
      await guardarEnCandidatosPublico(job.userId, n8nResult);
      await actualizarEstadoCV(job.userId, "processed", n8nResult);

      // Marcar como completado
      await doc.ref.update({
        status: "completed",
        completedAt: new Date(),
        result: n8nResult,
      });

      console.log(`✅ PDF procesado: ${job.userId}`);
    } catch (error) {
      console.error(`❌ Error procesando ${job.userId}:`, error);

      // Marcar como fallado
      await doc.ref.update({
        status: "failed",
        failedAt: new Date(),
        error: error.message,
      });

      await actualizarEstadoCV(job.userId, "error", { error: error.message });
    }
  }

  return { processed: pendingJobs.size };
};

// 🔥 MANTENER TODAS TUS FUNCIONES ACTUALES (NO CAMBIAR)
async function enviarAN8N(pdfArray, originalName) {
  const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
  const N8N_API_KEY = process.env.N8N_API_KEY;

  console.log(`📤 Enviando PDF a n8n: ${originalName}`);
  console.log(`📊 Array size: ${pdfArray.length} bytes`);

  try {
    const pdfBuffer = Buffer.from(pdfArray);
    
    // Verificar que el PDF es válido
    const header = pdfBuffer.slice(0, 4).toString();
    console.log(`🔍 PDF Header: ${header}`);
    if (!header.startsWith("%PDF")) {
      throw new Error("Invalid PDF: Header no coincide");
    }

    // Crear un File object (Node.js 20+) o Blob
    let pdfFile;
    try {
      pdfFile = new File([pdfBuffer], originalName, {
        type: "application/pdf",
      });
    } catch (e) {
      const { Blob } = await import("buffer");
      pdfFile = new Blob([pdfBuffer], { type: "application/pdf" });
      Object.defineProperty(pdfFile, "name", { value: originalName });
    }

    const n8nFormData = new FormData();
    n8nFormData.append("data", pdfFile);

    console.log(`📤 Enviando ${pdfBuffer.length} bytes...`);

    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "x-goog-api-key": N8N_API_KEY,
      },
      body: n8nFormData,
    });

    console.log(`📥 n8n status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ n8n error: ${response.status} - ${errorText}`);
      throw new Error(`n8n error ${response.status}: ${errorText}`);
    }

    const responseText = await response.text();
    console.log(`📄 Response length: ${responseText.length} chars`);

    if (!responseText || !responseText.trim()) {
      console.error(`⚠️ n8n devolvió respuesta vacía`);
      throw new Error("n8n returned empty response");
    }

    const responseData = JSON.parse(responseText);
    console.log("✅ n8n processed PDF successfully");

    return responseData;
  } catch (error) {
    console.error("❌ Error en enviarAN8N:", error);
    throw error;
  }
}

async function guardarEnCandidatosPublico(userId, n8nData) {
  const candidatoRef = adminDb.collection("candidatos_publico").doc(userId);

  try {
    const docSnapshot = await candidatoRef.get();
    
    const datosN8N = n8nData[0] || n8nData;
    const { userId: userIdDuplicado, ...datosLimpios } = datosN8N;

    const datosCandidato = {
      userId,
      ...datosLimpios,
      procesadoEn: new Date(),
      estado: "completado",
      ultimaActualizacion: new Date(),
    };

    if (docSnapshot.exists) {
      await candidatoRef.update(datosCandidato);
      console.log(`✅ Actualizado en candidatos_publico: ${userId}`);
    } else {
      await candidatoRef.set(datosCandidato);
      console.log(`✅ Creado en candidatos_publico: ${userId}`);
    }
  } catch (error) {
    console.error(`❌ Error guardando en candidatos_publico: ${userId}`, error);
    throw error;
  }
}

async function actualizarEstadoCV(userId, estado, datosAdicionales = {}) {
  const userRef = adminDb.collection("users").doc(userId);

  await userRef.set(
    {
      cvStatus: estado,
      cvLastProcessed: new Date(),
      ...datosAdicionales,
    },
    { merge: true }
  );

  console.log(`📝 Estado actualizado: ${userId} -> ${estado}`);
}